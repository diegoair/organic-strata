/* ─────────────────────────────────────────────────────────────────────────────
 * store.js — Organica's per-user cloud store, a drop-in superset of
 * Organica.presetStore (shared/core.js).
 *
 * LOAD ORDER: vendor/supabase-js.min.js → core.js → supabase.js → auth.js →
 *             store.js → tool script.  (store.js reassigns Organica.presetStore.)
 *
 * WHY A SUPERSET: every tool already does
 *     const PRESETS = Organica.presetStore('mytool'[, legacyKey]);
 *     PRESETS.read()  // sync → { [name]: snapshot }
 *     PRESETS.write(obj)
 * store.js keeps read()/write() SYNCHRONOUS against a localStorage cache (byte
 * identical to today), so nothing breaks if a tool never migrates. On top:
 *
 *   peek()        → obj (read-only) — read() without the parse while the cache
 *                   text is unchanged; for code that draws many entries. Shared
 *                   object: never mutate it, use read() to edit + write().
 *   pull()        → Promise<obj>  — refresh the cache from Postgres. No-op that
 *                   just resolves read() when signed out. Call once on init and
 *                   render the preset list from the result.
 *   push()        → Promise      — upsert the whole current cache (rarely needed;
 *                   write() already syncs incrementally).
 *   flushNow(ms)  → Promise<bool> — upload what is waiting now and resolve when the
 *                   account holds it (false on failure / after ms). Before a page
 *                   change that follows a write (FVS New project).
 *   onSync(cb)    → unsub fn      — cb(obj) after every successful pull, and
 *                   after a background write flush, so the UI can re-render.
 *   isRemote()    → bool          — signed in AND the cloud reachable this session.
 *
 * SIGNED OUT  → pure local mode, identical to the old presetStore (incl. the
 *               legacyKey forward-migration).
 * SIGNED IN   → first pull() with an empty server + non-empty local cache pushes
 *               the local copy up once (the "first-login migration"), then the
 *               server is source of truth. The cache is tagged with its user's id
 *               (<key>.owner): another user's copy is ignored, never uploaded. Writes are debounced + diffed +
 *               retried; a failed flush stays queued.
 *
 * BACKEND (Nov 26, 2026): Organica.store(tool, { backend: 'idb' }) keeps the cache in
 * memory + IndexedDB (shared/idb.js) instead of localStorage — for work that can grow
 * past the ~5 MB localStorage quota (an FVS project's boards). read()/write() stay
 * synchronous: the memory copy is filled first by
 *     await Organica.store.preload(tool)
 * (call it before the store is first read), every write goes through to IndexedDB.
 * The owner tag stays a small localStorage key. Organica.store.drop(tool) forgets a
 * store everywhere: memory, IndexedDB and its account rows.
 *
 * TABLE: presets (user_id uuid default auth.uid(), tool text, name text,
 *                 data jsonb, updated_at timestamptz, pk (user_id, tool, name))
 *        RLS: using / with check (user_id = auth.uid())
 * ───────────────────────────────────────────────────────────────────────────*/
(function (global) {
  'use strict';
  var Organica = global.Organica = global.Organica || {};
  var sb = Organica.sb;
  var auth = Organica.auth;

  // ── Whose copy is this? (Oct 6, 2026) ──
  // The localStorage cache is per browser, not per user. Each cache key carries an owner
  // marker (<key>.owner = the signed-in user's id, set on every write while signed in).
  // A copy tagged with ANOTHER user's id is never shown and never uploaded: on a shared
  // browser, user B's first pull must not push user A's saved work into B's account.
  // An untagged copy (signed-out local dev, or saved before this marker existed) keeps the
  // old behaviour: it is the first-login migration's source. On sign-out a tagged copy with
  // nothing waiting to go up is dropped — it is all on the server.
  var OWNER = '.owner';
  function uidNow() { return (auth && auth.userIdSync && auth.userIdSync()) || null; }
  function cacheOwner(key) { try { return localStorage.getItem(key + OWNER); } catch (e) { return null; } }
  function tagCache(key) { var uid = uidNow(); if (!uid) return; try { localStorage.setItem(key + OWNER, uid); } catch (e) {} }
  function foreignCache(key) { var uid = uidNow(), o = cacheOwner(key); return !!(uid && o && o !== uid); }
  function dropTaggedCache(key) {
    if (!cacheOwner(key)) return;   // untagged = local-only work, never dropped here
    try { localStorage.removeItem(key); localStorage.removeItem(key + OWNER); } catch (e) {}
  }

  var FLUSH_MS = 700;
  var instances = {};   // tool → store (one per tool per page)
  var leavers = [];     // each store's markUnsent, run on pagehide

  // ── the idb backend's memory copy (Nov 26, 2026) ──
  // mem[cacheKey] = the cached JSON text, filled by preload(); writes go through to IndexedDB, one in flight
  // per key, the latest text winning (a burst of writes costs one put, not one per write).
  var mem = {};
  var idbBusy = {}, idbNext = {}, idbDirty = {};   // idbDirty: the memory copy is newer than what IndexedDB holds
  function idbOn() { return !!Organica.idb; }
  var leaving = false;
  function journal(key) { try { localStorage.setItem(key + PENDING, mem[key]); } catch (e) {} }
  function idbPut(key) {
    idbDirty[key] = true;
    if (leaving && key in mem) journal(key);   // a save made by a later pagehide listener (FVS's own last autosave)
    if (idbBusy[key]) { idbNext[key] = true; return; }
    if (!(key in mem)) return;   // dropped meanwhile
    idbBusy[key] = true; idbNext[key] = false;
    var text = mem[key];
    Organica.idb.set(key, text).then(function (ok) {
      idbBusy[key] = false;
      if (ok && mem[key] === text) { idbDirty[key] = false; if (leaving === false) try { localStorage.removeItem(key + PENDING); } catch (e) {} }   // a journal from an earlier leave is now older
      if (idbNext[key]) idbPut(key);
    });
  }
  // Leaving the page: a put still in flight can be cut off with the page (the last autosave of a board runs on
  // pagehide). The newer copies go to localStorage as '<key>.pending' — synchronous — and preload() moves them back
  // into IndexedDB on the next load. Only what was not yet in IndexedDB, only at that moment: the quota is not
  // held for long. A copy too large for localStorage loses only that last change (as a full localStorage did before).
  // This listener runs before the tools' own (store.js loads first), so it also marks the page as leaving: a write
  // after it is journalled at once, in idbPut. A pageshow from the back/forward cache clears the mark.
  var PENDING = '.pending';
  global.addEventListener('pagehide', function () {
    leaving = true;
    Object.keys(idbDirty).forEach(function (key) { if (idbDirty[key] && key in mem) journal(key); });
    leavers.forEach(function (fn) { try { fn(); } catch (e) {} });   // rows written but not yet uploaded → '<key>.unsent'
  });
  global.addEventListener('pageshow', function (ev) { if (ev.persisted) leaving = false; });

  function makeStore(tool, legacyKey) {
    if (instances[tool]) return instances[tool];
    var opts = (legacyKey && typeof legacyKey === 'object') ? legacyKey : { legacyKey: legacyKey };
    legacyKey = opts.legacyKey;
    var useIdb = opts.backend === 'idb' && idbOn();

    var cacheKey = 'organica.' + tool + '.presets';
    var lastSynced = null;      // { [name]: data } snapshot of the server state
    var flushTimer = null;
    var flushing = false;      // one flush in flight
    var pending = false;        // a diff is waiting to go up
    var remote = false;         // signed in + a pull has succeeded
    var syncSubs = [];

    // the raw cached text: localStorage, or the idb backend's memory copy
    function getRaw() {
      if (useIdb) return cacheKey in mem ? mem[cacheKey] : null;
      return localStorage.getItem(cacheKey);
    }
    function setRaw(text) {
      if (useIdb) { mem[cacheKey] = text; idbPut(cacheKey); return; }
      localStorage.setItem(cacheKey, text);
    }

    function readCache() {
      if (foreignCache(cacheKey)) return {};   // another user's copy on this browser
      try {
        var cur = getRaw();
        if (cur !== null) return JSON.parse(cur || '{}');
        if (legacyKey) {
          var old = localStorage.getItem(legacyKey);
          if (old !== null) {
            localStorage.setItem(cacheKey, old);   // migrate forward, keep original
            return JSON.parse(old || '{}');
          }
        }
        return {};
      } catch (e) { return {}; }
    }

    // peek(): read() for code that only looks — a list that draws one thumbnail per entry calls it once per
    // entry, and read() parses the whole cache every time (110 saved FVS Components = 110 full parses per redraw).
    // The parse is reused while the cached text is unchanged. The object is SHARED: never mutate it — a caller
    // that edits and writes back uses read().
    var peekRaw = null, peekObj = null;
    function peekCache() {
      if (foreignCache(cacheKey)) return {};
      var cur;
      try { cur = getRaw(); } catch (e) { return readCache(); }
      if (cur === null) return readCache();   // nothing cached yet / the legacy-key migration path
      if (cur !== peekRaw) {
        try { peekObj = JSON.parse(cur || '{}'); } catch (e) { peekObj = {}; }
        peekRaw = cur;
      }
      return peekObj;
    }

    // quiet: a pull refreshing the cache from the account — nothing the user just saved, so no "Not saved" notice
    function writeCache(obj, quiet) {
      try { setRaw(JSON.stringify(obj)); tagCache(cacheKey); return true; }
      catch (e) { if (!quiet && Organica.storageFull) Organica.storageFull(tool); return false; }   // storage full: the shared notice; write() returns false
    }

    function fireSync(obj) {
      syncSubs.forEach(function (cb) { try { cb(obj); } catch (e) {} });
    }

    // ── the diff between the cache and the last known server state ──
    function computeDiff(next) {
      var base = lastSynced || {};
      var uid = auth && auth.userIdSync();
      var upserts = [], deletes = [];
      Object.keys(next).forEach(function (name) {
        if (JSON.stringify(next[name]) !== JSON.stringify(base[name])) {
          upserts.push({ user_id: uid, tool: tool, name: name, data: next[name] });
        }
      });
      Object.keys(base).forEach(function (name) {
        if (!(name in next)) deletes.push(name);
      });
      return { upserts: upserts, deletes: deletes };
    }

    // flushNow() callers waiting for the account to hold the cache: settled when a flush ends with nothing left to send
    // (true), or fails (false — the retry and the unsent marker carry on without them)
    var waiters = [];
    function settle(ok) {
      var w = waiters; waiters = [];
      w.forEach(function (res) { res(ok); });
    }
    function flush() {
      flushTimer = null;
      if (!remote || !sb) { settle(false); return; }
      if (flushing) { pending = true; return; }         // one flush in flight — coalesce
      if (!(auth && auth.userIdSync())) { pending = true; flushTimer = setTimeout(flush, 1500); return; }   // session not ready — retry
      var next = readCache();
      var d = computeDiff(next);
      if (!d.upserts.length && !d.deletes.length) { pending = false; clearUnsent(); settle(true); return; }

      var jobs = [];
      if (d.upserts.length) {
        jobs.push(sb.from('presets')
          .upsert(d.upserts, { onConflict: 'user_id,tool,name' }));
      }
      if (d.deletes.length) {
        jobs.push(sb.from('presets').delete()
          .eq('tool', tool).in('name', d.deletes));
      }
      flushing = true;
      Promise.all(jobs).then(function (results) {
        flushing = false;
        var err = results.find(function (r) { return r && r.error; });
        if (err) { pending = true; flushTimer = setTimeout(flush, 2000); settle(false); return; }   // retry later
        lastSynced = next;
        pending = false;
        fireSync(next);
        if (pending) { if (waiters.length) flush(); else queueFlush(); }   // written meanwhile: a waiter wants that too
        else { clearUnsent(); settle(true); }
      }).catch(function () { flushing = false; pending = true; flushTimer = setTimeout(flush, 2000); settle(false); });
    }

    // ── unsent rows across a page change (Dec 2, 2026) ──
    // A write queues its upload FLUSH_MS later; a page that changes sooner (FVS's New project writes the Project index
    // and navigates at once) used to take the upload with it, and the next page's pull() then replaced the cache with
    // the account's copy — the row was gone. On pagehide, a store with a write still waiting names those rows in
    // '<key>.unsent' (each with the value it started from), and the next pull() keeps them as if this page had made
    // them: mergePending, so a row the account changed meanwhile still follows the account.
    var UNSENT = cacheKey + '.unsent';
    function clearUnsent() { try { localStorage.removeItem(UNSENT); } catch (e) {} }
    function markUnsent() {
      if (!remote || !pending || foreignCache(cacheKey)) return;   // pending stays true while an upload is in flight
      var base = lastSynced || {}, next = readCache(), d = computeDiff(next), rows = {};
      d.upserts.forEach(function (u) { rows[u.name] = u.name in base ? { v: base[u.name] } : {}; });
      d.deletes.forEach(function (n) { rows[n] = { v: base[n] }; });
      if (!Object.keys(rows).length) return;
      try { localStorage.setItem(UNSENT, JSON.stringify({ uid: auth && auth.userIdSync(), rows: rows })); } catch (e) {}
    }
    leavers.push(markUnsent);
    // → { local, base } to merge over `server` (only the marked rows differ from it), or null
    function takeUnsent(server, uid) {
      var m = null;
      try { m = JSON.parse(localStorage.getItem(UNSENT) || 'null'); } catch (e) {}
      if (!m || !m.rows || m.uid !== uid) { if (m) clearUnsent(); return null; }
      var local = readCache(), mineLocal = {}, mineBase = {};
      Object.keys(server).forEach(function (k) { mineLocal[k] = server[k]; mineBase[k] = server[k]; });
      Object.keys(m.rows).forEach(function (k) {
        if (k in local) mineLocal[k] = local[k]; else delete mineLocal[k];
        if ('v' in m.rows[k]) mineBase[k] = m.rows[k].v; else delete mineBase[k];
      });
      return { local: mineLocal, base: mineBase };
    }

    function queueFlush() {
      pending = true;
      if (flushTimer) clearTimeout(flushTimer);
      flushTimer = setTimeout(flush, FLUSH_MS);
    }

    var store = {
      key: cacheKey,

      // ── unchanged sync contract ──
      read: readCache,
      peek: peekCache,
      write: function (obj) {
        var ok = writeCache(obj);
        if (remote) { queueFlush(); if (leaving) markUnsent(); }   // a save made by a later pagehide listener
        return ok;
      },

      // ── cloud ──
      pull: function () {
        var uid = auth && auth.userIdSync();
        if (!sb || !uid) return Promise.resolve(readCache());   // local-only mode
        return sb.from('presets').select('name,data').eq('tool', tool)
          .then(function (r) {
            if (r.error) { return readCache(); }                // offline / paused
            var server = {};
            (r.data || []).forEach(function (row) { server[row.name] = row.data; });

            var local = readCache();
            var serverEmpty = Object.keys(server).length === 0;
            var localHas = Object.keys(local).length > 0;

            remote = true;

            if (serverEmpty && localHas) {
              // first-login migration: push the local library up once
              lastSynced = {};
              writeCache(local, true);
              queueFlush();
              fireSync(local);
              return local;
            }
            // A diff may still be pending from an offline edit, or a failed flush waiting for its retry:
            // keep those rows over the server copy, else the retry finds nothing to send and the edit is lost.
            // …or a page closed before its upload went (the '.unsent' marker): its rows are kept the same way.
            var left = pending ? null : takeUnsent(server, uid);
            var merged = pending ? mergePending(server, local, lastSynced || {}) : left ? mergePending(server, left.local, left.base) : server;
            if (left) { clearUnsent(); if (JSON.stringify(merged) !== JSON.stringify(server)) pending = true; }
            lastSynced = server;
            writeCache(merged, true);
            if (pending) queueFlush();
            server = merged;
            fireSync(server);
            return server;
          })
          .catch(function () { return readCache(); });
      },

      push: function () {
        if (!remote) return Promise.resolve();
        lastSynced = {};            // force every row to count as changed
        return new Promise(function (res) { flush(); res(); });
      },

      // flushNow(ms) → Promise<bool>: send what is waiting now, not FLUSH_MS later, and resolve once the account holds
      // it (true), or when the upload fails / is not possible / takes longer than ms (false). For a page change
      // right after a write. Nothing waiting → true at once.
      flushNow: function (ms) {
        if (!remote || !sb) return Promise.resolve(false);
        if (!pending && !flushing) return Promise.resolve(true);
        return new Promise(function (res) {
          var done = false, t = setTimeout(function () { if (!done) { done = true; res(false); } }, ms || 3000);
          waiters.push(function (ok) { if (!done) { done = true; clearTimeout(t); res(ok); } });
          if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
          if (!flushing) flush();
        });
      },

      onSync: function (cb) {
        syncSubs.push(cb);
        return function () {
          var i = syncSubs.indexOf(cb);
          if (i >= 0) syncSubs.splice(i, 1);
        };
      },

      isRemote: function () { return remote; },
      backend: useIdb ? 'idb' : 'local',
    };

    // Re-pull when the user signs in / out mid-session.
    if (auth && auth.onChange) {
      auth.onChange(function (session) {
        if (session) { store.pull(); }
        else {
          remote = false; lastSynced = null;
          if (!pending && cacheOwner(cacheKey)) {
            if (useIdb) { delete mem[cacheKey]; Organica.idb.del(cacheKey); }
            dropTaggedCache(cacheKey);
          }
        }
      });
    }

    instances[tool] = store;
    return store;
  }

  // mergePending(server, local, base) → the cache to keep after a pull while local edits are still waiting to
  // go up. server = the rows just pulled; local = the cache now; base = the rows as last synced (what the local
  // edits started from). A row that differs between local and base was edited here and has not reached the
  // account yet; every other row comes from the server.
  // The rule (Diego, Nov 26, 2026): a row edited only here is kept; a row the account changed too (another
  // device, another tab) — the account wins, and the page is told once.
  function mergePending(server, local, base) {
    var out = {}, lost = 0, same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
    Object.keys(server).forEach(function (k) { out[k] = server[k]; });
    var names = Object.keys(local).concat(Object.keys(base));
    names.forEach(function (k, i) {
      if (names.indexOf(k) !== i) return;
      var mine = !same(local[k], base[k]);            // edited (or added, or deleted) here, not yet sent
      if (!mine) return;
      var theirs = !same(server[k], base[k]);         // …and changed in the account meanwhile
      if (theirs) { if (!same(server[k], local[k])) lost++; return; }   // the account wins
      if (k in local) out[k] = local[k]; else delete out[k];
    });
    if (lost && Organica.notice) Organica.notice('Changed on another device or tab: ' + (lost === 1 ? 'one change made here was' : lost + ' changes made here were') + ' replaced by the account copy.', { kind: 'info' });
    return out;
  }
  makeStore.mergePending = mergePending;   // for scripts/test-store-merge.mjs

  Organica.store = makeStore;

  // preload(tool) → Promise: fill an idb-backed store's memory copy from IndexedDB. Call it (and await it) before
  // the store is first read; for a localStorage store it does nothing.
  makeStore.preload = function (tool) {
    var key = 'organica.' + tool + '.presets';
    if (!idbOn() || key in mem) return Promise.resolve();
    var left = null;
    try { left = localStorage.getItem(key + PENDING); } catch (e) {}
    if (left != null) {   // the last page closed before its put was done: that copy is the newest
      mem[key] = left;
      return Organica.idb.set(key, left).then(function (ok) { if (ok) try { localStorage.removeItem(key + PENDING); } catch (e) {} });
    }
    return Organica.idb.get(key).then(function (text) { if (text != null && !(key in mem)) mem[key] = text; });
  };

  // drop(tool) → Promise: forget a store everywhere — the memory copy, IndexedDB, localStorage and, signed in,
  // its account rows. For deleting a whole FVS project; never for a library.
  makeStore.drop = function (tool) {
    var key = 'organica.' + tool + '.presets';
    delete mem[key];
    delete instances[tool];
    delete idbDirty[key];
    try { localStorage.removeItem(key); localStorage.removeItem(key + OWNER); localStorage.removeItem(key + PENDING); localStorage.removeItem(key + '.unsent'); } catch (e) {}
    var jobs = [idbOn() ? Organica.idb.del(key) : Promise.resolve()];
    if (sb && auth && auth.userIdSync && auth.userIdSync()) {
      jobs.push(sb.from('presets').delete().eq('tool', tool).then(function (r) { return !r.error; }));
    }
    return Promise.all(jobs);
  };
  // Back-compat: every existing `Organica.presetStore('x'[, legacy])` call now
  // gets the synced store. .read()/.write() stay synchronous, so no call site
  // breaks; tools opt into cloud by calling .pull() and .onSync().
  Organica.presetStore = makeStore;
  // ── Genesis library ───────────────────────────────────────────────────────
  // The library is { sets, forms }: `sets` is a small ordered structure (ids,
  // names, ordered member-id lists), `forms` is the pool of user seeds, each a
  // {id, name, svg, type, genType?, genParams?} object with a possibly-large
  // inline SVG. This stores ONE ROW PER SEED in the `seeds` table (visible,
  // per-user, typed columns for name/svg/type/gen_* + `data` holding the whole
  // seed verbatim so tool-specific fields survive), and the `sets` structure as
  // one small `presets` row (tool='library', name='meta'). Saving one seed
  // upserts one row, not the whole library.
  //
  //   Organica.store.library → { read(), write({sets,forms}), pull(), push(),
  //                              onSync(cb), isRemote() }
  //
  // read()/write() are synchronous over the same organica.library.forms cache
  // key + { sets, forms } shape that Genesis, FVS and Colornet already use, so
  // those readers are unchanged.
  function makeLibrary() {
    var CACHE = 'organica.library.forms';
    var BASE_CACHE = 'organica.library.base';   // global read-only Base Seeds
    var LEGACY = 'organica_library';
    var lastSeeds = null;   // { seed_id: JSON.stringify(seed) } — last server state
    var lastMeta = null;    // JSON.stringify({ sets })
    var remote = false, pending = false, flushTimer = null;
    var subs = [];

    // Pre-uniform-id (organic-N / basic-X / user-<ts> / organic-forms / set_<x>)
    // → seed-/set- ids. A stale client cache still holds the old ids; remap it
    // before the additive reconcile so a migrated seed isn't re-uploaded as a
    // "local-only" duplicate under its dead id.
    var LEG_SEED = {
      'organic-1': 'seed-breath', 'organic-2': 'seed-heartbeat', 'organic-3': 'seed-metaballs',
      'organic-7': 'seed-drop-fall', 'organic-9': 'seed-lava-detach', 'organic-13': 'seed-flower-bloom',
      'organic-14': 'seed-petal-turn', 'organic-21': 'seed-caterpillar', 'organic-26': 'seed-amoeba',
      'organic-28': 'seed-mitosis', 'organic-37': 'seed-sun', 'organic-41': 'seed-bubble-cluster',
      'organic-56': 'seed-line', 'basic-square': 'seed-square', 'basic-circle': 'seed-circle',
      'basic-triangle': 'seed-triangle', 'basic-arc': 'seed-arc', 'basic-hexagon': 'seed-hexagon',
      'basic-star': 'seed-star',
    };
    function legSeed(id) {
      if (LEG_SEED[id]) return LEG_SEED[id];
      if (typeof id === 'string' && id.indexOf('user-') === 0) {
        var n = parseInt(id.slice(5), 10);
        return isNaN(n) ? id : 'seed-' + n.toString(36);
      }
      return id;
    }
    function legSet(id) {
      if (id === 'organic-forms') return 'set-base';
      if (typeof id === 'string' && id.indexOf('set_') === 0) return id.replace(/_/g, '-');
      return id;
    }
    function remapLib(lib) {
      if (!lib) return lib;
      (lib.forms || []).forEach(function (f) { if (f && f.id) f.id = legSeed(f.id); });
      (lib.sets || []).forEach(function (s) {
        if (s) {
          s.id = legSet(s.id);
          if (Array.isArray(s.forms)) s.forms = s.forms.map(legSeed);
        }
      });
      return lib;
    }

    // Base Seeds live in the `base_seeds` table — one shared, read-only set for
    // every user, only the project owner can change them (no write policy).
    // Cached separately; consumers merge them in as the built-in set's members.
    function baseForms() {
      try {
        var raw = localStorage.getItem(BASE_CACHE);
        var arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
      } catch (e) { return []; }
    }

    function read() {
      if (foreignCache(CACHE)) return { sets: [], forms: [] };   // another user's copy on this browser
      try {
        var cur = localStorage.getItem(CACHE);
        if (cur === null) {
          var old = localStorage.getItem(LEGACY);
          if (old !== null) { localStorage.setItem(CACHE, old); cur = old; }
        }
        if (cur === null) return { sets: [], forms: [] };
        var o = JSON.parse(cur);
        return {
          sets: Array.isArray(o.sets) ? o.sets : [],
          forms: Array.isArray(o.forms) ? o.forms : [],
        };
      } catch (e) { return { sets: [], forms: [] }; }
    }
    function writeCache(lib, quiet) {
      try { localStorage.setItem(CACHE, JSON.stringify(lib)); tagCache(CACHE); return true; }
      catch (e) { if (!quiet && Organica.storageFull) Organica.storageFull('library'); return false; }
    }
    function fire(lib) { subs.forEach(function (cb) { try { cb(lib); } catch (e) {} }); }

    function seedRow(uid, f) {
      return {
        user_id: uid, seed_id: f.id,
        name: f.name || null, svg: f.svg || null, type: f.type || null,
        gen_type: f.genType || null, gen_params: f.genParams || null,
        data: f,
      };
    }

    var flushing = false;
    // Base-seed ids live in base_seeds, never in a user's `seeds` rows.
    function baseIdSet() {
      var s = {};
      baseForms().forEach(function (f) { if (f && f.id) s[f.id] = 1; });
      return s;
    }

    function flush() {
      flushTimer = null;
      if (!remote || !sb) return;
      if (flushing) { pending = true; return; }         // one flush in flight — coalesce
      var uid = auth && auth.userIdSync();
      if (!uid) { pending = true; flushTimer = setTimeout(flush, 1500); return; }   // session not ready — retry
      var lib = read();
      var isBase = baseIdSet();

      var nextSeeds = {};
      (lib.forms || []).forEach(function (f) {
        // only real user seeds (seed-<token>) go to the `seeds` table — never a
        // base-seed id, never a stale legacy id (organic-N / user-<ts>).
        if (f && f.id && f.id.indexOf('seed-') === 0 && !isBase[f.id]) {
          nextSeeds[f.id] = JSON.stringify(f);
        }
      });
      var base = lastSeeds || {};
      var upserts = [], deletes = [];
      Object.keys(nextSeeds).forEach(function (id) {
        var f = (lib.forms || []).find(function (x) { return x && x.id === id; });
        if (f && nextSeeds[id] !== base[id]) upserts.push(seedRow(uid, f));
      });
      Object.keys(base).forEach(function (id) {
        if (!(id in nextSeeds)) deletes.push(id);
      });

      var metaStr = JSON.stringify({ sets: lib.sets || [] });
      var metaChanged = metaStr !== lastMeta;

      var jobs = [];
      if (upserts.length) jobs.push(sb.from('seeds')
        .upsert(upserts, { onConflict: 'user_id,seed_id' }));
      if (deletes.length) jobs.push(sb.from('seeds')
        .delete().eq('user_id', uid).in('seed_id', deletes));
      if (metaChanged) jobs.push(sb.from('presets').upsert(
        { user_id: uid, tool: 'library', name: 'meta', data: { sets: lib.sets || [] } },
        { onConflict: 'user_id,tool,name' }));

      if (!jobs.length) { pending = false; return; }
      flushing = true;
      Promise.all(jobs).then(function (rs) {
        flushing = false;
        if (rs.some(function (r) { return r && r.error; })) { pending = true; flushTimer = setTimeout(flush, 2000); return; }
        lastSeeds = nextSeeds; lastMeta = metaStr; pending = false; fire(lib);
        if (pending) queueFlush();
      }).catch(function () { flushing = false; pending = true; flushTimer = setTimeout(flush, 2000); });
    }
    function queueFlush() {
      pending = true;
      if (flushTimer) clearTimeout(flushTimer);
      flushTimer = setTimeout(flush, FLUSH_MS);
    }

    // ── unsent seeds across a page change (Dec 4, 2026, pre-launch review — as the preset stores' '<key>.unsent') ──
    // pull() already keeps a seed the account lacks; what a page change lost was an EDIT to a seed the account has, a
    // delete, or a change to the sets (the account's copy won). On pagehide a write still waiting (or in flight) names
    // those seed ids and the sets here; the next pull() takes the local copy for them and uploads it.
    var UNSENT = CACHE + '.unsent';
    function clearUnsent() { try { localStorage.removeItem(UNSENT); } catch (e) {} }
    leavers.push(function () {
      if (!remote || !(pending || flushing) || foreignCache(CACHE)) return;
      var lib = read(), base = lastSeeds || {}, now = {}, ids = [];
      (lib.forms || []).forEach(function (f) { if (f && f.id) now[f.id] = JSON.stringify(f); });
      Object.keys(now).forEach(function (id) { if (id in base && now[id] !== base[id]) ids.push(id); });
      Object.keys(base).forEach(function (id) { if (!(id in now)) ids.push(id); });
      var sets = JSON.stringify({ sets: lib.sets || [] }) !== lastMeta;
      if (!ids.length && !sets) return;
      try { localStorage.setItem(UNSENT, JSON.stringify({ uid: auth && auth.userIdSync(), ids: ids, sets: sets })); } catch (e) {}
    });

    var api = {
      read: read,
      write: function (lib) {
        var ok = writeCache(lib);
        if (remote) queueFlush();
        return ok;
      },
      baseForms: baseForms,

      pull: function () {
        // Base Seeds are world-readable — refresh their cache even signed out.
        var baseJob = sb
          ? sb.from('base_seeds').select('data').order('position').then(function (r) {
              if (!r.error && Array.isArray(r.data)) {
                try {
                  localStorage.setItem(BASE_CACHE,
                    JSON.stringify(r.data.map(function (x) { return x.data; })));
                } catch (e) {}
              }
            }).catch(function () {})
          : Promise.resolve();

        var uid = auth && auth.userIdSync();
        if (!sb || !uid) return baseJob.then(function () { return read(); });

        return Promise.all([
          sb.from('seeds').select('seed_id,data'),
          // a plain select (not .maybeSingle) so 0 rows is an HTTP-200 empty
          // array, not a 406 the browser console flags.
          sb.from('presets').select('name,data').eq('tool', 'library').in('name', ['meta', '__blob__']),
          baseJob,
        ]).then(function (res) {
          if (res[0].error) return read();
          remote = true;
          var rows = res[0].data || [];
          var libRows = (res[1] && res[1].data) || [];
          var libRow = function (nm) {
            var hit = libRows.find(function (r) { return r.name === nm; });
            return hit ? hit.data : null;
          };
          var meta = libRow('meta');
          var blob = libRow('__blob__');

          // Local source of truth for anything the server doesn't have yet:
          // the localStorage cache, falling back to the old single-blob row.
          // Remap legacy ids first so a migrated seed isn't seen as local-only.
          var local = remapLib(read());
          if ((!local.forms || !local.forms.length) &&
              blob && Array.isArray(blob.forms) && blob.forms.length) {
            local = remapLib({ sets: blob.sets || local.sets || [], forms: blob.forms });
          }

          // ADDITIVE reconcile — never drop a local seed just because the
          // server lacks it (pre-cloud seeds, or a half-finished migration).
          // Server rows win where ids overlap; local-only seeds get pushed up.
          var serverForms = rows.map(function (r) { return r.data; }).filter(Boolean);
          var haveId = {};
          serverForms.forEach(function (f) { if (f && f.id) haveId[f.id] = 1; });
          var localOnly = (local.forms || []).filter(function (f) {
            return f && f.id && !haveId[f.id];
          });

          var forms = serverForms.concat(localOnly);
          var unsent = null;
          try { unsent = JSON.parse(localStorage.getItem(UNSENT) || 'null'); } catch (e) {}
          if (unsent && unsent.uid !== uid) unsent = null;
          if (unsent && Array.isArray(unsent.ids) && unsent.ids.length) {   // this browser's last edits win for the seeds it named
            var mine = {}; (local.forms || []).forEach(function (f) { if (f && f.id) mine[f.id] = f; });
            var named = {}; unsent.ids.forEach(function (id) { named[id] = 1; });
            forms = forms.filter(function (f) { return !(f && named[f.id]) || mine[f.id]; })   // deleted here: stays deleted
              .map(function (f) { return f && named[f.id] && mine[f.id] ? mine[f.id] : f; });
          }
          var rawSets = unsent && unsent.sets && local.sets ? local.sets
                      : (meta && Array.isArray(meta.sets) && meta.sets.length) ? meta.sets
                      : (local.sets && local.sets.length ? local.sets : []);
          var seenSet = {}, sets = [];
          rawSets.forEach(function (s) {
            if (s && s.id) { s.id = legSet(s.id); if (!seenSet[s.id]) { seenSet[s.id] = 1; sets.push(s); } }
          });
          var lib = { sets: sets, forms: forms };

          lastSeeds = {};
          rows.forEach(function (r) { lastSeeds[r.seed_id] = JSON.stringify(r.data); });
          lastMeta = meta ? JSON.stringify({ sets: meta.sets || [] }) : null;

          writeCache(lib, true);
          // push local-only seeds (+ the meta row if it's missing / stale)
          if (localOnly.length || lastMeta !== JSON.stringify({ sets: sets }) || pending || unsent) {
            queueFlush();
          }
          clearUnsent();   // the local copy is in the cache now; the flush just queued uploads it
          fire(lib);
          return lib;
        }).catch(function () { return read(); });
      },
      push: function () {
        if (!remote) return Promise.resolve();
        lastSeeds = {}; lastMeta = null;
        return new Promise(function (res) { flush(); res(); });
      },
      onSync: function (cb) {
        subs.push(cb);
        return function () { var i = subs.indexOf(cb); if (i >= 0) subs.splice(i, 1); };
      },
      isRemote: function () { return remote; },
    };

    if (auth && auth.onChange) {
      auth.onChange(function (session) {
        if (session) api.pull();
        else { remote = false; lastSeeds = null; lastMeta = null; if (!pending) dropTaggedCache(CACHE); }
      });
    }
    return api;
  }
  Organica.store.library = makeLibrary();
})(typeof window !== 'undefined' ? window : this);
