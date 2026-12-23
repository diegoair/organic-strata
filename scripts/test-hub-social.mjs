#!/usr/bin/env node
// The hub's Social card (Nov 25, 2026; a card and a dialog since Dec 23 — docs/SOCIAL-EXPORT.md §6c): it opens the dialog and
// takes the focus back, the page mounts no loop of its own; the eight loops in the picker, the
// file count (a still is PNG + SVG), the hint, the remembered ticks; Export makes one ZIP of the picked loop (PNG · SVG · MP4)
// while the controls lock; closing the dialog does not stop it; Cancel stops with no file. The hub is owner-only: the test answers
// Organica.auth.user() with the owner (the id is the page's own) before the page's scripts run; nothing else is stubbed.
// Usage: scripts/test-hub-social.sh
import { openChrome } from './lib/chrome-page.mjs';

const P = await openChrome({ timeoutMs: 6 * 60 * 1000 });
await P.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
  // core.js assigns a fresh window.Organica: fit the auth accessor onto whatever object is assigned
  let O = window.Organica, real = null;
  const fit = o => { if (o && !Object.getOwnPropertyDescriptor(o, 'auth')) Object.defineProperty(o, 'auth', { configurable: true, set(v) { real = v; },
    get() { return real && Object.assign(Object.create(real), { user: () => Promise.resolve({ id: '997a1f53-23b2-40bb-8a4a-90b0aacb7921', user_metadata: {} }) }); } }); };
  Object.defineProperty(window, 'Organica', { configurable: true, get() { return O; }, set(v) { O = v; fit(O); } });
  fit(O);
})()` });
await P.goto('/hub/', 'window.__hubSocial && Organica.hero');
const out = await P.ev(`const r = [], ck = (n, ok, got) => r.push((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' — ' + JSON.stringify(got)));
  const $ = id => document.getElementById(id), tick = (id, v) => { const e = $(id); e.checked = v; e.dispatchEvent(new Event('change', { bubbles: true })); };
  ck('on the hub (owner gate passed)', location.pathname === '/hub/', location.pathname);
  const shown = () => $('social-dialog').getBoundingClientRect().width > 0;
  ck('no loop on the page, dialog closed', !Organica.hero.current && !shown() && !document.querySelector('main canvas, .hub-section canvas'));
  $('btn-social-open').focus(); $('btn-social-open').click(); await new Promise(r => setTimeout(r, 100));
  ck('the card opens the dialog, focus inside', shown() && $('social-dialog').contains(document.activeElement));
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await new Promise(r => setTimeout(r, 100));
  ck('Escape closes it, focus back on the card', !shown() && document.activeElement === $('btn-social-open'), document.activeElement.id);
  $('btn-social-open').click(); await new Promise(r => setTimeout(r, 100));
  const opts = [...$('soc-loop').options].map(o => o.textContent);
  ck('eight loops, the first picked', opts.length === 8 && $('soc-loop').value === 'a', [opts, $('soc-loop').value]);
  ck('12 files by default', $('btn-social').textContent === 'Export 12 files', $('btn-social').textContent);
  ['sz-4x5', 'sz-9x16', 'sz-16x9'].forEach(id => tick(id, false)); tick('soc-video', false);
  ck('a still is PNG + SVG', $('btn-social').textContent === 'Export 2 files', $('btn-social').textContent);
  ck('ticks remembered', JSON.parse(localStorage.getItem('organica.hub.social'))['sz-4x5'] === false);
  tick('soc-video', true); $('soc-loop').value = 'h'; $('soc-loop').dispatchEvent(new Event('change', { bubbles: true }));
  for (let i = 0; i < 60 && !/\\(\\d+ s\\)/.test($('social-hint').textContent); i++) await new Promise(r => setTimeout(r, 50));   // the picked loop's file loads first (one file per loop)
  ck('hint: laid out per size, the loop’s length', /laid out for its shape; the video is one loop \\(\\d+ s\\)\\./.test($('social-hint').textContent), $('social-hint').textContent);
  // Export: watch the lock; the dialog closes on the way
  let got = null; const dl = Organica.download; Organica.download = (b, name) => { got = { b, name }; };
  const run = __hubSocial.run(); await new Promise(res => setTimeout(res, 200));
  ck('running: Cancel, controls locked, bar shown', $('btn-social').textContent === 'Cancel' && $('soc-loop').disabled && $('sz-1x1').disabled && !$('social-progress').hidden);
  $('btn-social-close').click(); await new Promise(r => setTimeout(r, 50)); ck('Close leaves it running', !shown() && $('btn-social').textContent === 'Cancel');
  await run;
  ck('a ZIP named after the loop', got && got.b.type === 'application/zip' && /^organica-stacks.*\\.zip$/.test(got.name), got && got.name);
  const z = new Uint8Array(await got.b.arrayBuffer()), dv = new DataView(z.buffer), names = [];
  for (let p = 0; dv.getUint32(p, true) === 0x04034b50;) { const csz = dv.getUint32(p + 18, true), nl = dv.getUint16(p + 26, true), xl = dv.getUint16(p + 28, true); names.push(new TextDecoder().decode(z.subarray(p + 30, p + 30 + nl))); p += 30 + nl + xl + csz; }
  ck('ZIP: 1:1 PNG, SVG, MP4', JSON.stringify(names) === JSON.stringify(['organica-stacks-1x1.png', 'organica-stacks-1x1.svg', 'organica-stacks-1x1.mp4']), names);
  ck('after: unlocked, bar hidden', !$('soc-loop').disabled && $('social-progress').hidden && $('btn-social').textContent === 'Export 3 files', $('btn-social').textContent);
  got = null; const run2 = __hubSocial.run(); await new Promise(res => setTimeout(res, 300)); await __hubSocial.run(); await run2;
  ck('Cancel: no file, back to Export', got === null && $('btn-social').textContent === 'Export 3 files');
  Organica.download = dl;
  return r.join('\\n');`);
// Overprint (G) lays itself out per format: 9:16 only loads the 9:16 model
const out2 = await P.ev(`const r = [], ck = (n, ok, got) => r.push((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' — ' + JSON.stringify(got)));
  const $ = id => document.getElementById(id), tick = (id, v) => { const e = $(id); e.checked = v; e.dispatchEvent(new Event('change', { bubbles: true })); };
  ['sz-4x5', 'sz-1x1', 'sz-16x9'].forEach(id => tick(id, false)); tick('sz-9x16', true); tick('soc-video', false); tick('soc-stills', true); $('soc-loop').value = 'g';
  const urls = [], f0 = window.fetch; window.fetch = (u, ...a) => { urls.push(String(u)); return f0(u, ...a); };
  let got = null; const dl = Organica.download; Organica.download = b => { got = b; };
  await __hubSocial.run(); Organica.download = dl; window.fetch = f0;
  ck('G at 9:16 loads the 9:16 model, and exports', got && urls.some(u => u.endsWith('/shared/hero/print-model-9x16.json')), urls);
  return r.join('\\n');`);
console.log(out + '\n' + out2);
const all = out + '\n' + out2;
const bad = all.split('\n').filter(l => l.startsWith('✗')).length + P.errors.length;
if (P.errors.length) console.log('page errors:', P.errors);
console.log(bad ? 'Hub social: FAIL — ' + bad : 'Hub social: PASS — ' + all.split('\n').filter(l => l.startsWith('✓')).length + ' checks');
await P.close(bad ? 1 : 0);   // close() exits the process: the code must go through it
