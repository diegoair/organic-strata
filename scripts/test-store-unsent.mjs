#!/usr/bin/env node
// shared/store.js — a write whose upload had not gone when the page changed (Dec 2, 2026: FVS New project wrote the
// Project index and navigated at once; the next page's pull() replaced the cache with the account's copy and the new
// Project was gone). Replays page loads over the real store.js: one shared localStorage, one fake account.
// No browser, no network. Usage: node scripts/test-store-unsent.mjs
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = fs.readFileSync(new URL('../shared/store.js', import.meta.url), 'utf8');
let bad = 0, n = 0;
const ck = (name, ok, got) => { n++; if (!ok) bad++; console.log((ok ? '  ✓ ' : '  ✗ ') + name + (ok ? '' : ' — ' + JSON.stringify(got))); };

function world(rows) {
  const ls = new Map();
  return {
    ls,
    account: { ...rows },   // the 'fvs-projects' rows
    localStorage: { getItem: k => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)), removeItem: k => ls.delete(k) },
  };
}
function fakeSb(w) {
  return {
    from() {
      return {
        select() { return { eq: () => Promise.resolve({ data: Object.entries(w.account).map(([name, data]) => ({ name, data })), error: null }) }; },
        upsert(rows) { if (w.hang) return new Promise(() => {}); rows.forEach(r => { w.account[r.name] = r.data; }); return Promise.resolve({ error: null }); },
        delete() { return { eq: () => ({ in: (_c, names) => { names.forEach(k => delete w.account[k]); return Promise.resolve({ error: null }); } }) }; },
      };
    },
  };
}
// One page load. uid: who is signed in. Timers only run when the test says so (a page that changes kills them).
function page(w, uid = 'u1') {
  const timers = [], listeners = {};
  const ctx = {
    localStorage: w.localStorage, console, JSON, Promise, Object,
    setTimeout: (fn, ms) => { timers.push({ fn, ms, on: true }); return timers.length; },
    clearTimeout: id => { if (timers[id - 1]) timers[id - 1].on = false; },
    addEventListener: (type, fn) => { (listeners[type] = listeners[type] || []).push(fn); },
  };
  ctx.window = ctx;
  ctx.Organica = { sb: fakeSb(w), auth: { userIdSync: () => uid, onChange: () => {} } };
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  return {
    store: ctx.Organica.store('fvs-projects'),
    leave() { (listeners.pagehide || []).forEach(fn => fn({})); },
    async runTimers() { for (let i = 0; i < timers.length; i++) { const t = timers[i]; if (t.on) { t.on = false; t.fn(); await tick(); } } },
  };
}
const tick = () => new Promise(r => setTimeout(r, 0));
const UNSENT = 'organica.fvs-projects.presets.unsent';

// 1 — the bug: write, leave before the upload; the next page keeps the row and uploads it
{
  const w = world({ pA: { name: 'Project 1' } });
  const p1 = page(w); await p1.store.pull();
  const all = p1.store.read(); all.pNEW = { name: 'Poppy' }; p1.store.write(all);
  p1.leave();
  ck('leaving with an upload waiting writes the unsent marker', w.ls.has(UNSENT), [...w.ls.keys()]);
  const p2 = page(w); const idx = await p2.store.pull();
  ck('the next page keeps the new row after its pull', 'pNEW' in idx && idx.pNEW.name === 'Poppy', idx);
  ck('the marker is used once', !w.ls.has(UNSENT), [...w.ls.keys()]);
  await p2.runTimers();
  ck('…and the row reaches the account', w.account.pNEW && w.account.pNEW.name === 'Poppy', w.account);
}
// 2 — flushNow: the upload goes before the page changes; nothing left to carry
{
  const w = world({ pA: { name: 'Project 1' } });
  const p1 = page(w); await p1.store.pull();
  const all = p1.store.read(); all.pNEW = { name: 'Poppy' }; p1.store.write(all);
  const ok = await p1.store.flushNow(3000);
  ck('flushNow resolves true once the account holds the row', ok === true && !!w.account.pNEW, { ok, account: w.account });
  p1.leave();
  ck('nothing waiting: no marker on leave', !w.ls.has(UNSENT), [...w.ls.keys()]);
  ck('flushNow with nothing waiting: true at once', (await p1.store.flushNow(10)) === true);
}
// 3 — the account changed the same row meanwhile: the account wins (Diego, Nov 26, 2026)
{
  const w = world({ pA: { name: 'Project 1' } });
  const p1 = page(w); await p1.store.pull();
  const all = p1.store.read(); all.pA = { name: 'Renamed here' }; p1.store.write(all);
  p1.leave();
  w.account.pA = { name: 'Renamed on another device' };
  const idx = await page(w).store.pull();
  ck('a row changed in the account too: the account wins', idx.pA.name === 'Renamed on another device', idx);
}
// 4 — a delete still waiting is carried too
{
  const w = world({ pA: { name: 'Project 1' }, pB: { name: 'Diego Test' } });
  const p1 = page(w); await p1.store.pull();
  const all = p1.store.read(); delete all.pB; p1.store.write(all);
  p1.leave();
  const p2 = page(w); const idx = await p2.store.pull();
  ck('a delete made before leaving stays deleted', !('pB' in idx) && 'pA' in idx, idx);
  await p2.runTimers();
  ck('…and goes from the account', !('pB' in w.account), w.account);
}
// 5 — another user's marker on this browser is ignored
{
  const w = world({ pA: { name: 'Project 1' } });
  const p1 = page(w, 'u1'); await p1.store.pull();
  const all = p1.store.read(); all.pNEW = { name: 'Poppy' }; p1.store.write(all);
  p1.leave();
  const w2 = { ...w, account: { pZ: { name: 'Their project' } } };
  const idx = await page(w2, 'u2').store.pull();
  ck("another user's unsent rows never reach this account", !('pNEW' in idx) && !('pNEW' in w2.account), { idx, account: w2.account });
}
// 6 — rows the page did not touch still follow the account (a stale cache never wins)
{
  const w = world({ pA: { name: 'Project 1' }, pB: { name: 'Diego Test' } });
  const p1 = page(w); await p1.store.pull();
  const all = p1.store.read(); all.pNEW = { name: 'Poppy' }; p1.store.write(all);
  p1.leave();
  w.account.pB = { name: 'Diego Test (renamed elsewhere)' };
  const idx = await page(w).store.pull();
  ck('an untouched row takes the account copy', idx.pB.name === 'Diego Test (renamed elsewhere)' && idx.pNEW.name === 'Poppy', idx);
}
// 7 — the upload already started when the page went (pre-launch review, Dec 4, 2026): the browser aborts that request;
// `pending` stays true until the upload answers, so the row is marked and the next page keeps and uploads it
{
  const w = world({ pA: { name: 'Project 1' } });
  const p1 = page(w); await p1.store.pull();
  w.hang = true;   // the upload never answers
  const all = p1.store.read(); all.pNEW = { name: 'Poppy' }; p1.store.write(all);
  await p1.runTimers();   // the flush starts and stays in flight
  p1.leave();
  ck('an upload in flight writes the unsent marker', w.ls.has(UNSENT), [...w.ls.keys()]);
  w.hang = false;
  const p2 = page(w); const idx = await p2.store.pull();
  ck('…the next page keeps the row', idx.pNEW && idx.pNEW.name === 'Poppy', idx);
  await p2.runTimers();
  ck('…and uploads it', w.account.pNEW && w.account.pNEW.name === 'Poppy', w.account);
}

console.log(bad ? `store unsent: FAIL — ${bad} of ${n}` : `store unsent: PASS — ${n} checks`);
process.exit(bad ? 1 : 0);
