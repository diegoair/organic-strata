#!/usr/bin/env node
// shared/store.js — Organica.store.library across a page change (Dec 4, 2026, pre-launch review). pull() always kept a
// seed the account lacked; an EDIT to a seed the account has, a delete, or a change to the sets made just before the
// page changed was lost (the account's copy won). On pagehide '<cache>.unsent' names them; the next pull() keeps them.
// Replays page loads over the real store.js: one shared localStorage, one fake account. Usage:
// node scripts/test-store-library-unsent.mjs
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = fs.readFileSync(new URL('../shared/store.js', import.meta.url), 'utf8');
let bad = 0, n = 0;
const ck = (name, ok, got) => { n++; if (!ok) bad++; console.log((ok ? '  ✓ ' : '  ✗ ') + name + (ok ? '' : ' — ' + JSON.stringify(got))); };
const UNSENT = 'organica.library.forms.unsent';

function world(seeds, sets) {
  const ls = new Map();
  return {
    ls, seeds: { ...seeds }, meta: sets ? { sets } : null,
    localStorage: { getItem: k => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)), removeItem: k => ls.delete(k), key: () => null, length: 0 },
  };
}
function fakeSb(w) {
  return {
    from(table) {
      if (table === 'base_seeds') return { select: () => ({ order: () => Promise.resolve({ data: [], error: null }) }) };
      if (table === 'seeds') return {
        select: () => Promise.resolve({ data: Object.entries(w.seeds).map(([seed_id, data]) => ({ seed_id, data })), error: null }),
        upsert(rows) { rows.forEach(r => { w.seeds[r.seed_id] = r.data; }); return Promise.resolve({ error: null }); },
        delete: () => ({ eq: () => ({ in: (_c, ids) => { ids.forEach(id => delete w.seeds[id]); return Promise.resolve({ error: null }); } }) }),
      };
      return {   // presets: the library's 'meta' row
        select: () => ({ eq: () => ({ in: () => Promise.resolve({ data: w.meta ? [{ name: 'meta', data: w.meta }] : [], error: null }) }) }),
        upsert(row) { w.meta = row.data; return Promise.resolve({ error: null }); },
      };
    },
  };
}
function page(w, uid = 'u1') {
  const timers = [], listeners = {};
  const ctx = {
    localStorage: w.localStorage, console, JSON, Promise, Object, Array,
    setTimeout: (fn) => { timers.push({ fn, on: true }); return timers.length; },
    clearTimeout: id => { if (timers[id - 1]) timers[id - 1].on = false; },
    addEventListener: (type, fn) => { (listeners[type] = listeners[type] || []).push(fn); },
  };
  ctx.window = ctx;
  ctx.Organica = { sb: fakeSb(w), auth: { userIdSync: () => uid, onChange: () => {} } };
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  return {
    lib: ctx.Organica.store.library,
    leave() { (listeners.pagehide || []).forEach(fn => fn({})); },
    async runTimers() { for (let i = 0; i < timers.length; i++) { const t = timers[i]; if (t.on) { t.on = false; t.fn(); await tick(); } } },
  };
}
const tick = () => new Promise(r => setTimeout(r, 0));
const seed = (id, name) => ({ id, name, svg: '<svg/>' });

// 1 — an edit to a seed the account has, made just before leaving, is kept and uploaded
{
  const w = world({ 'seed-a': seed('seed-a', 'leaf') }, [{ id: 'set-base', name: 'Base' }]);
  const p1 = page(w); await p1.lib.pull();
  const lib = p1.lib.read(); lib.forms[0] = seed('seed-a', 'leaf renamed'); p1.lib.write(lib);
  p1.leave();
  ck('leaving with an edit waiting writes the unsent marker', w.ls.has(UNSENT), [...w.ls.keys()]);
  const p2 = page(w); const got = await p2.lib.pull();
  ck('the next page keeps the edit', got.forms.find(f => f.id === 'seed-a').name === 'leaf renamed', got.forms);
  ck('…and clears the marker', !w.ls.has(UNSENT));
  await p2.runTimers();
  ck('…and uploads it', w.seeds['seed-a'].name === 'leaf renamed', w.seeds);
}
// 2 — a delete stays deleted
{
  const w = world({ 'seed-a': seed('seed-a', 'leaf'), 'seed-b': seed('seed-b', 'drop') }, [{ id: 'set-base', name: 'Base' }]);
  const p1 = page(w); await p1.lib.pull();
  const lib = p1.lib.read(); lib.forms = lib.forms.filter(f => f.id !== 'seed-b'); p1.lib.write(lib);
  p1.leave();
  const p2 = page(w); const got = await p2.lib.pull();
  ck('a delete made before leaving stays deleted', !got.forms.some(f => f.id === 'seed-b'), got.forms);
  await p2.runTimers();
  ck('…and goes from the account', !('seed-b' in w.seeds), w.seeds);
}
// 3 — a change to the sets is kept
{
  const w = world({ 'seed-a': seed('seed-a', 'leaf') }, [{ id: 'set-base', name: 'Base' }]);
  const p1 = page(w); await p1.lib.pull();
  const lib = p1.lib.read(); lib.sets = lib.sets.concat({ id: 'set-new', name: 'Mine' }); p1.lib.write(lib);
  p1.leave();
  const got = await page(w).lib.pull();
  ck('a new set made before leaving is kept', got.sets.some(s => s.id === 'set-new'), got.sets);
}
// 4 — nothing waiting: no marker, the account wins
{
  const w = world({ 'seed-a': seed('seed-a', 'leaf') }, [{ id: 'set-base', name: 'Base' }]);
  const p1 = page(w); await p1.lib.pull();
  p1.leave();
  ck('nothing waiting: no marker', !w.ls.has(UNSENT));
  w.seeds['seed-a'] = seed('seed-a', 'renamed elsewhere');
  const got = await page(w).lib.pull();
  ck('…the account copy is taken', got.forms[0].name === 'renamed elsewhere', got.forms);
}
// 5 — another user's marker is ignored
{
  const w = world({ 'seed-a': seed('seed-a', 'leaf') }, [{ id: 'set-base', name: 'Base' }]);
  const p1 = page(w, 'u1'); await p1.lib.pull();
  const lib = p1.lib.read(); lib.forms[0] = seed('seed-a', 'mine'); p1.lib.write(lib);
  p1.leave();
  w.seeds['seed-a'] = seed('seed-a', 'theirs');
  const got = await page(w, 'u2').lib.pull();
  ck("another user's marker does not win", got.forms.find(f => f.id === 'seed-a').name === 'theirs', got.forms);
}

console.log(bad ? `store library unsent: FAIL — ${bad} of ${n}` : `store library unsent: PASS — ${n} checks`);
process.exit(bad ? 1 : 0);
