#!/usr/bin/env node
// FVS: a saved Component or Element opens as it was saved (Dec 2, 2026). The Palette's Shading (inkShades, saved since
// Nov 20, 2026) and a Component's Clip to cell were written on save and drawn in the thumbnails, but dropped when the
// piece was opened in the editor — it came back flat, or with the Shading of whatever was open before.
// Usage: node --experimental-websocket --no-warnings scripts/test-fvs-reopen.mjs — exits 1 on a failure.
import { openChrome } from './lib/chrome-page.mjs';

const P = await openChrome({ timeoutMs: 3 * 60 * 1000 });
await P.goto('/fvs/', 'window.__fvs && window.__fvs.isReady');
const rows = await P.ev(`const F = window.__fvs, q = id => document.getElementById(id), w = ms => new Promise(r => setTimeout(r, ms));
  const rows = [], check = (n, ok, got) => rows.push((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' — ' + got));
  const keys = () => Object.keys(F.state.inkShades || {}).sort().join(',');
  const A = '#e5000d', B = '#b1c7c5', stamp = Date.now().toString(36);
  const shade = { type: 'linear', angle: 180, stops: [B, '#326b67'], shadow: false, amount: 70 };
  const other = { type: 'radial', angle: 0, stops: [B, '#000000'], shadow: false, amount: 40 };
  // a Component saved with a shaded ink and Clip to cell on
  F.setTier('component'); await w(500);
  q('btn-generate').click(); await w(900);
  F.state.colors = [A, B]; F.state.inkShades = { [B]: JSON.parse(JSON.stringify(shade)) }; F.buildPalette(); await w(100);
  const clip = q('chk-component-clip'); clip.checked = true; clip.dispatchEvent(new Event('change', { bubbles: true })); await w(100);
  const ent = F.buildLibraryEntry(), CN = 'Reopen comp ' + stamp;
  check('the saved Component carries its Shading and Clip', ent.inkShades && ent.inkShades[B] && ent.clip === true, JSON.stringify({ s: !!ent.inkShades, c: ent.clip }));
  const lib = F.LIBRARY.read(); lib[CN] = ent; F.LIBRARY.write(lib);
  // something else open: another palette, a different Shading on the same hex, no clip
  F.state.colors = ['#000000', B]; F.state.inkShades = { [B]: JSON.parse(JSON.stringify(other)) }; F.buildPalette();
  clip.checked = false; clip.dispatchEvent(new Event('change', { bubbles: true })); await w(100);
  const n0 = F.state.elements.length;
  F.openSavedComponent(CN); await w(600);
  // it opens as a new Element on the board, in Component Edit (Diego, Dec 4, 2026: double-click opens its edit)
  check('a Component opens as a new Element, in Component Edit', F.state.elements.length === n0 + 1 && F.state.componentEditMode === true, F.state.elements.length + ' ' + F.state.componentEditMode);
  const got = (F.state.inkShades || {})[B];
  check('opened: its own Shading, not the one open before', got && got.type === 'linear' && got.angle === 180, JSON.stringify(got));
  check('opened: Clip to cell on, the switch and the view button too', F.state.componentClip === true && clip.checked && q('btn-component-view-clip').getAttribute('aria-pressed') === 'true', F.state.componentClip + ' ' + clip.checked);
  // a Component saved with no Shading and no clip opens without any
  F.state.inkShades = {}; F.buildPalette(); clip.checked = false; clip.dispatchEvent(new Event('change', { bubbles: true })); await w(80);
  const plain = F.buildLibraryEntry(), PN = 'Reopen plain ' + stamp, lib2 = F.LIBRARY.read(); lib2[PN] = plain; F.LIBRARY.write(lib2);
  F.state.inkShades = { [B]: JSON.parse(JSON.stringify(other)) }; clip.checked = true; clip.dispatchEvent(new Event('change', { bubbles: true })); await w(80);
  F.openSavedComponent(PN); await w(600);
  check('a Component saved without Shading opens without any (nothing left over)', keys() === '' && F.state.componentClip === false && !clip.checked, keys() + ' ' + F.state.componentClip);
  // an Element saved with a shaded ink
  F.setTier('element'); await w(400);
  F.state.colors = [A, B]; F.state.inkShades = { [B]: JSON.parse(JSON.stringify(shade)) }; F.buildPalette(); await w(80);
  const EN = F.saveElementVariant(0, false, false, '0°', 'Reopen el ' + stamp);
  F.state.colors = ['#000000']; F.state.inkShades = {}; F.buildPalette();
  const n1 = F.state.elements.length;
  F.openSavedElement(EN); await w(500);
  check('an Element opens as a new Element, in its single view', F.state.elements.length === n1 + 1 && F.boards.element.single === true && F.state.elements.find(e => e.id === F.state.activeElement).name === EN, F.state.elements.length + ' ' + F.boards.element.single);
  const ge = (F.state.inkShades || {})[B];
  check('an Element opens with its Shading', ge && ge.type === 'linear', JSON.stringify(ge));
  // clean up
  const l3 = F.LIBRARY.read(); delete l3[CN]; delete l3[PN]; F.LIBRARY.write(l3);
  const e3 = F.ELEMENT_LIB.read(); delete e3[EN]; F.ELEMENT_LIB.write(e3);
  return rows;`);
const errs = P.errors.filter(e => !/supabase|Failed to fetch|net::/i.test(String(e)));
if (errs.length) rows.push('✗ page errors — ' + errs.slice(0, 3).join(' | '));
console.log(rows.join('\n'));
const bad = rows.filter(r => r.startsWith('✗')).length;
console.log(bad ? `FVS reopen: FAIL — ${bad} of ${rows.length}` : `FVS reopen: PASS — ${rows.length} checks`);
await P.close(bad ? 1 : 0);   // close() exits the process: the code goes with it
