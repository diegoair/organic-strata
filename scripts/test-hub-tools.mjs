#!/usr/bin/env node
// The hub's cards and Show in menu switches (Dec 23, 2026 — hub/index.html, Organica.toolState in shared/tools.js): every tool has
// a card with a switch beside its link; the switch saves once per change, reverts with a notice when the save fails, and the menus
// follow (Loom, the public home at four widths). Only the network is faked: the tool_state table is a Map behind fetch(), kept in
// localStorage so it outlives a page change. The real table's owner-only rule is NOT covered here (scripts/sql/tool-state.sql).
// Usage: node --experimental-websocket --no-warnings scripts/test-hub-tools.mjs [hub|home] — one half (they run side by side in
// test-fvs.mjs), or both with no argument. Exits 1 on a failure.
import { openChrome } from './lib/chrome-page.mjs';
const PART = process.argv[2] || 'all';
const P = await openChrome({ timeoutMs: 120000 });
const rows = [], check = (n, ok, got) => rows.push((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' — ' + JSON.stringify(got)));
await P.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
  let O = window.Organica, real = null;
  const fit = o => { if (o && location.pathname === '/hub/' && !Object.getOwnPropertyDescriptor(o, 'auth')) Object.defineProperty(o, 'auth', { configurable: true, set(v) { real = v; },
    get() { return real && Object.assign(Object.create(real), { user: () => Promise.resolve({ id: '997a1f53-23b2-40bb-8a4a-90b0aacb7921', user_metadata: {} }) }); } }); };
  Object.defineProperty(window, 'Organica', { configurable: true, get() { return O; }, set(v) { O = v; fit(O); } });
  const f = window.fetch, db = () => JSON.parse(localStorage.getItem('test.db') || '{}');
  window.__posts = 0;
  window.fetch = async (u, o) => {
    const url = String(u && u.url || u); if (!url.includes('/rest/v1/tool_state')) return f(u, o);
    const json = (b, s) => new Response(JSON.stringify(b), { status: s || 200, headers: { 'content-type': 'application/json' } });
    if (localStorage.getItem('test.fail')) return json({ message: 'denied', code: '42501' }, 403);
    if (o && o.method === 'POST') { window.__posts++; const r = [].concat(JSON.parse(o.body))[0], d = db(); d[r.path] = r.active; localStorage.setItem('test.db', JSON.stringify(d)); return json([{ path: r.path }], 201); }
    return json(Object.entries(db()).sort().map(([path, active]) => ({ path, active })));
  };
})()` });
const width = (w, h = 800) => P.cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
const W = 'const w = ms => new Promise(r => setTimeout(r, ms)), q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)]; ';
const menu = `({ groups: qa('.org-mega__title').map(e => e.textContent), links: qa('.org-mega__link').map(e => e.textContent), foot: qa('.org-mega__foot-row').filter(e => e.offsetParent || getComputedStyle(e).display !== 'none').map(e => e.textContent) })`;

let r;
if (PART !== 'home') {
await width(1440);
await P.goto('/hub/', 'document.querySelector("#hub-tools input:not(:disabled)")');
r = await P.ev(W + `const boxes = qa('#hub-tools input'), all = Organica.tools.flatMap(g => g.items).length + 1;
  const box = p => q('#hub-tools input[data-path="' + p + '"]'), res = { all, cards: qa('#hub-tools .hub-card').length, on: boxes.filter(b => b.checked).map(b => b.dataset.path),
    nested: qa('a input, a button').length, names: boxes.every(b => /^Show in menu, ./.test(b.getAttribute('aria-label'))), texts: qa('.hub-card__text').every(e => e.textContent.length > 10),
    head: q('#hub-tools-title').textContent, over: document.documentElement.scrollWidth > innerWidth, exp: qa('#hub-explorations .hub-card').length, docs: qa('#hub-documentation .hub-card').length };
  res.menu0 = ${menu};
  res.groups = qa('.hub-group').map(g => [g.querySelector('h3').textContent, ...[...g.querySelectorAll('h4')].map(e => e.textContent)].join('|')).join(' / ');
  res.want = Organica.tools.concat({ group: 'Chain them all', items: [Organica.toolsPipeline] }).map(g => [g.group, ...g.items.map(i => i[0])].join('|')).join(' / ');
  const pics = qa('#hub-tools .hub-card__pic img'); pics.forEach(i => { i.loading = 'eager'; }); await Promise.all(pics.map(i => i.decode().catch(() => 0)));
  res.pics = pics.filter(i => i.naturalWidth === 640 && i.alt === '').length; res.ratio = pics.every(i => Math.abs(i.clientWidth / i.clientHeight - 1.5) < 0.02);
  const rest = qa('#hub-explorations .hub-card, #hub-documentation .hub-card').map(c => c.querySelector('.hub-card__pic img')); rest.forEach(i => { if (i) i.loading = 'eager'; }); await Promise.all(rest.map(i => i && i.decode().catch(() => 0)));
  res.rest = rest.filter(i => i && i.naturalWidth === 640 && i.alt === '').length;
  const l = box('/loom/'); l.click(); l.click(); l.click(); await w(600);
  res.posts = __posts; res.saved = Organica.toolState.isActive('/loom/'); res.head1 = q('#hub-tools-title').textContent; res.menu1 = ${menu};
  box('/rhizome/').click(); await w(600); res.menu2 = ${menu};
  localStorage.setItem('test.fail', '1'); const s = box('/spore/'); s.click(); await w(700);
  res.reverted = !s.checked && !Organica.toolState.isActive('/spore/'); res.notice = (q('.org-notice') || {}).textContent; localStorage.removeItem('test.fail');
  s.focus(); s.click(); await w(600); res.focus = document.activeElement === s; res.again = Organica.toolState.isActive('/spore/'); s.click(); await w(600);
  q('.org-account__trigger').click(); await w(300); const items = qa('.org-account__item').map(e => getComputedStyle(e)); res.account = items.length === 4 && items.every(c => c.display === 'block' && c.textDecorationLine === 'none' && parseFloat(c.paddingLeft) > 0);
  const left = new Event('beforeunload', { cancelable: true }); dispatchEvent(left); res.quiet = !left.defaultPrevented;
  return res;`);
check('a card and a switch for every tool, Rhizome included', r.cards === r.all && r.names && r.texts, r);
check('the tools stand in the menu’s groups, in its order', r.groups === r.want, [r.groups, r.want]);
check('every tool has its still, loaded, 3:2', r.pics === r.all && r.ratio, [r.pics, r.ratio]);
check('every exploration and document has its still, loaded', r.rest === r.exp + r.docs && r.rest > 40, [r.rest, r.exp, r.docs]);
check('only the two launch tools are on at the start', r.on.join() === '/fvs/,/tunesutra/', r.on);
check('no control inside a link', r.nested === 0, r.nested);
check('the count', r.head === `Tools ${r.all} · 2 in the menu` && r.head1 === `Tools ${r.all} · 3 in the menu`, [r.head, r.head1]);
check('explorations and documentation are listed; no sideways scroll', r.exp > 10 && r.docs > 10 && !r.over, r);
check('the menu starts with the two, groups without a tool are gone', r.menu0.links.join() === 'Organic Visual System,Organic Palette' && r.menu0.groups.length === 2, r.menu0);
check('three quick flips save once', r.posts === 1 && r.saved, r.posts);
check('the menu follows without a reload; Rhizome has its row', r.menu1.links.includes('Loom') && !r.menu1.foot.join().includes('Rhizome') && r.menu2.foot.join().includes('Rhizome'), [r.menu1, r.menu2]);
check('a failed save reverts and says so', r.reverted && /Not saved: Spore is still hidden from the menu\./.test(r.notice), r);
check('the account menu’s items keep their look', r.account, r.account);
check('…and saves on the next try, focus kept, nothing left pending', r.again && r.focus && r.quiet, r);

await P.goto('/hub/?k', 'document.querySelector("#hub-tools input:not(:disabled)")');
await P.ev(`document.querySelector('#hub-tools .hub-card__link').focus(); return 1;`);
const ring = `const e = document.activeElement, c = getComputedStyle(e); return { what: e.className || e.type, ring: c.outlineStyle === 'solid' && parseFloat(c.outlineWidth) >= 1 };`, seen = [];
for (let i = 0; i < 2; i++) { for (const type of ['keyDown', 'keyUp']) await P.cdp('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }); await P.sleep(100); seen.push(await P.ev(ring)); }
check('Tab goes link → its switch → the next card, each with the focus ring', seen[0].what === 'checkbox' && /hub-card__link/.test(seen[1].what) && seen.every(x => x.ring), seen);
await P.ev(`localStorage.setItem('test.fail', '1'); return 1;`);
await P.goto('/hub/?f', 'document.querySelector("#tools-error") && document.querySelector("#tools-error").textContent');
r = await P.ev(W + `const all = qa('#hub-tools input'); localStorage.removeItem('test.fail'); return { off: all.length > 20 && all.every(b => b.disabled), t: q('#tools-error').textContent };`);
check('the state cannot be read: the message, every switch disabled', r.off && /Could not load/.test(r.t), r);

await P.goto('/loom/', 'document.querySelector(".org-mega")');
r = await P.ev(W + `await w(400); return ${menu};`);
check('a tool page: the active tools only, explorations in the foot', r.links.join() === 'Organic Visual System,Loom,Organic Palette' && /Explorations/.test(r.foot.join()), r);
}

if (PART !== 'hub') for (const [n, db] of [['0', { '/fvs/': false, '/tunesutra/': false }], ['2', {}], ['all', null]]) for (const w of [1200, 901, 860, 375]) {
  await width(w, 700);
  await P.goto('/', 'document.querySelector(".org-mega")');
  await P.ev(`const all = {}; Organica.tools.forEach(g => g.items.forEach(i => all[i[1]] = true)); all['/rhizome/'] = true; localStorage.removeItem('organica.tools.active'); localStorage.setItem('test.db', JSON.stringify(${JSON.stringify(db)} || all)); return 1;`);
  await P.goto('/?r=' + n + w, 'document.querySelector(".org-mega")');
  r = await P.ev(W + `await w(500); const b = q('.org-header__nav'), p = q('.org-mega'), vis = e => !!e && getComputedStyle(e).display !== 'none';
    const res = { btn: vis(b), inline: vis(q('.org-header__links')), n: qa('.org-mega__link').length, over: document.documentElement.scrollWidth > innerWidth, header: q('.org-header').scrollWidth <= q('.org-header').clientWidth };
    if (res.btn) { b.click(); await w(400); const c = p.getBoundingClientRect(); res.open = p.dataset.open === 'true'; res.fits = c.bottom <= innerHeight + 1 && p.scrollWidth <= p.clientWidth + 1;
      res.foot = qa('.org-mega__foot-row').filter(vis).map(e => e.textContent).join(' | ');
      const how = qa('.org-mega a[href="#how"]').find(a => a.offsetParent); if (how) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await w(300); res.esc = p.dataset.open !== 'true' && document.activeElement === b; b.click(); await w(400); how.click(); await w(400); res.closed = p.dataset.open !== 'true'; } }
    return res;`);
  const t = `home, ${n} active, ${w} px: `, narrow = w <= 900;
  check(t + 'links inline or in the menu, never lost', narrow ? !r.inline && r.btn && /How it works/.test(r.foot) && r.closed && r.esc : r.inline && !/How it works/.test(r.foot || ''), r);
  check(t + 'the menu button and its tools', r.btn === (n !== '0' || narrow) && r.n === (n === '0' ? 0 : n === '2' ? 2 : 24) && !/Explorations/.test(r.foot || ''), r);
  check(t + 'fits the window', !r.over && r.header && (!r.btn || (r.open && r.fits)), r);
}
const errs = P.errors.filter(e => !/supabase|Failed to fetch|net::|403/i.test(String(e)));
check('no page errors', !errs.length, errs.slice(0, 3));
console.log(rows.join('\n'));
const bad = rows.filter(x => x.startsWith('✗')).length;
console.log(bad ? `Hub tools (${PART}): FAIL — ${bad} of ${rows.length}` : `Hub tools (${PART}): PASS — ${rows.length} checks`);
await P.close(bad ? 1 : 0);
