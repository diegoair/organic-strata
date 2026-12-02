#!/usr/bin/env node
// The compact site menu (Dec 1, 2026 — shared/header.js mountLinksMenu): a header with its own site links (.org-header__links,
// the home) shows them inline above 900 px; below, the shared nav button left of the logo opens the same links as a dropdown —
// Esc closes it and returns focus, a link click closes it, and the header never gets the tools mega menu.
// Usage: node --experimental-websocket --no-warnings scripts/test-header-links-menu.mjs — exits 1 on a failure.
import { openChrome } from './lib/chrome-page.mjs';
const P = await openChrome({ timeoutMs: 120000 });
const rows = [], check = (n, ok, got) => rows.push((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' — ' + got));
for (const w of [860, 800, 1200]) {
  await P.cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 600, deviceScaleFactor: 1, mobile: false });
  await P.goto('/', 'document.querySelector(".org-header")');
  const r = await P.ev(`const w = ms => new Promise(r => setTimeout(r, ms)); await w(300);
    const q = s => document.querySelector(s), vis = e => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
    const btn = q('.org-header__nav--links'), menu = q('.org-header__menu');
    const res = { mega: !!q('.org-mega'), btn: vis(btn), links: vis(q('.org-header__links')), first: q('.org-header').firstElementChild === btn,
      label: btn && btn.getAttribute('aria-label'), items: menu ? [...menu.querySelectorAll('a')].map(a => a.textContent).join(' · ') : '' };
    if (res.btn) {
      btn.click(); await w(300);
      res.open = menu.dataset.open === 'true' && btn.getAttribute('aria-expanded') === 'true' && btn.querySelector('menu-icon').getAttribute('state') === 'close';
      res.left = Math.abs(menu.getBoundingClientRect().left - btn.getBoundingClientRect().left) < 2;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await w(300);
      res.esc = menu.dataset.open !== 'true' && document.activeElement === btn;
      btn.click(); await w(250); menu.querySelector('a[href="#how"]').click(); await w(300);
      res.linkCloses = menu.dataset.open !== 'true';
    }
    return res;`);
  check(w + ' px: no tools mega menu on a header with its own links', !r.mega, JSON.stringify(r));
  if (w < 900) {
    check(w + ' px: links hidden, the Menu button first in the header', !r.links && r.btn && r.first && r.label === 'Menu', JSON.stringify(r));
    check('…its dropdown holds the same three links', r.items === 'Organic Visual System · Organic Palette · How it works', r.items);
    check('…opens (aria-expanded, the icon an X), anchored under the button', r.open && r.left, JSON.stringify(r));
    check('…Esc closes it and returns focus; a link click closes it', r.esc && r.linkCloses, JSON.stringify(r));
  } else check('1200 px: the links inline, no Menu button', r.links && !r.btn, JSON.stringify(r));
}
const errs = P.errors.filter(e => !/supabase|Failed to fetch|net::/i.test(String(e)));
check('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
console.log(rows.join('\n'));
const bad = rows.filter(r => r.startsWith('✗')).length;
console.log(bad ? `Header links menu: FAIL — ${bad} of ${rows.length}` : `Header links menu: PASS — ${rows.length} checks`);
await P.close(bad ? 1 : 0);   // close() exits the process: the code goes with it
