#!/usr/bin/env node
// FVS Symbol › Fit, Anchor and Clip to cell on the selection (Dec 1, 2026 — docs/FVS-SYMBOL-CONTROL.md §2): with nothing
// selected they are off and say why; ⌘A makes them act on every cell. Clip to cell is per cell (`cell.clip`, absent = the
// Symbol's value): a clipped cell stops at its edge in the SVG and the PNG, the button reads pressed / mixed / off from the
// selection, Overlap turns off only the Symbol's value, and a Symbol with no `cell.clip` draws byte-identical.
// Usage: node --experimental-websocket --no-warnings scripts/test-fvs-symbol-clip.mjs — exits 1 on a failure.
import { openChrome } from './lib/chrome-page.mjs';

const P = await openChrome({ timeoutMs: 4 * 60 * 1000 });
await P.goto('/fvs/', 'window.__fvs && window.__fvs.isReady');
const rows = await P.ev(`const F = window.__fvs, q = id => document.getElementById(id), w = ms => new Promise(r => setTimeout(r, ms));
  const set = (id, v) => { const e = q(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
  const rows = [], check = (n, ok, got) => rows.push((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' — ' + got));
  const sel = async ix => { F.state.symbolSelection = new Set(ix); F.renderSymbolCanvasOnly(); F.renderCellPropertiesPanel(); await w(80); };
  F.setTier('element'); await w(400);
  set('sel-element-fillmode', 'fill'); await w(80);
  const nm = F.saveElementVariant(0, false, false, '0°', 'Clip test ' + Date.now().toString(36));
  F.setTier('symbol'); await w(700);
  set('sel-symcanvas-preset', 'Square 1:1'); set('sel-symgrid-gen', 'rectangular'); await w(400);
  set('symgen-cols', 3); set('symgen-rows', 1); await w(450);
  F.state.symbolCells = F.state.symbolCells.map(F.emptySymbolCell);
  const C = F.state.symbolCells;
  ['#ff0000', '#0000ff', '#00ff00'].forEach((col, i) => { F.patchCell(C[i], F.railPatch('element', nm)); C[i].color = col; });
  F.state.symbolClipEnabled = false; F.state.symbolOverlap.amount = 0; F.state.symbolOverlap.blend = 'normal';
  C.slice(0, 3).forEach(c => { c.scale = 1.6; });   // each content spills into its neighbours
  F.renderSymbol(); await w(200);
  const svg0 = F.buildSymbolSVG();
  // a pixel inside cell 0, near cell 1: cell 1 (drawn later) spills over it unless it is clipped
  const probe = () => {
    const grid = F.getSymbolGrid(), fr = F.symbolFrame(grid), b = document.createElement('canvas'); b.width = fr.w; b.height = fr.h;
    F.drawSymbolCanvas(b.getContext('2d'));
    const it = F.buildSymbolItems(), a = it.find(x => x.index === 0), c = it.find(x => x.index === 1), x = Math.round(a.cx + (c.cx - a.cx) * 0.42);
    const d = b.getContext('2d').getImageData(x, Math.round(a.cy), 1, 1).data;
    return d[0] > 200 && d[2] < 60 ? 'red' : d[2] > 200 && d[0] < 60 ? 'blue' : d[0] + ',' + d[1] + ',' + d[2];
  };
  const fit = q('btn-symbol-fit-all-cover'), clip = q('btn-symbol-view-clip'), anchor = q('btn-symbol-anchor');
  // nothing selected
  await sel([]);
  check('nothing selected: Fit, Anchor, Clip off, saying why', [fit, anchor, clip].every(b => !b.disabled && b.getAttribute('aria-disabled') === 'true') && /select cells first/.test(fit.getAttribute('aria-label')) && /select cells first/.test(clip.getAttribute('aria-label')) && !/all cells/.test(fit.getAttribute('aria-label')), [fit.getAttribute('aria-disabled'), anchor.getAttribute('aria-disabled'), clip.getAttribute('aria-disabled'), fit.getAttribute('aria-label')].join(' / '));
  check('…with no own clip: cell 1 spills over cell 0', probe() === 'blue', probe());
  fit.click(); anchor.click(); await w(80);
  check('…a press does nothing, Anchor\\'s flyout stays shut', C.slice(0, 3).every(c => c.fitMode !== 'cover') && anchor.getAttribute('aria-expanded') !== 'true', C.slice(0, 3).map(c => c.fitMode).join(',') + ' / ' + anchor.getAttribute('aria-expanded'));
  if (anchor.getAttribute('aria-expanded') === 'true') anchor.click();
  // ⌘A
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', metaKey: true, bubbles: true, cancelable: true })); await w(120);
  check('⌘A: every cell selected, Fit on', F.state.symbolSelection.size === C.length && !fit.disabled && fit.getAttribute('aria-disabled') !== 'true' && /selected cells/.test(fit.getAttribute('aria-label')), F.state.symbolSelection.size + ' / ' + fit.getAttribute('aria-label'));
  const fits0 = C.map(c => ({ fitMode: c.fitMode, coverAxis: c.coverAxis }));
  fit.click(); await w(100);
  check('…Cover on every cell', C.slice(0, 3).every(c => c.fitMode === 'cover'), C.slice(0, 3).map(c => c.fitMode).join(','));
  C.forEach((c, i) => { c.fitMode = fits0[i].fitMode; if (fits0[i].coverAxis == null) delete c.coverAxis; else c.coverAxis = fits0[i].coverAxis; });
  // Clip on cell 1 only
  await sel([1]);
  check('one cell selected: Clip on, not pressed', !clip.disabled && clip.getAttribute('aria-pressed') === 'false', clip.getAttribute('aria-pressed'));
  clip.click(); await w(120);
  check('a press clips that cell only', C[1].clip === true && C[0].clip == null && C[2].clip == null && clip.getAttribute('aria-pressed') === 'true', JSON.stringify(C.slice(0, 3).map(c => c.clip)));
  check('…it stops at its edge (PNG)', probe() === 'red', probe());
  check('…and in the SVG: a clip path on cell 1 only', /clip-cell-1-/.test(F.buildSymbolSVG()) && !/clip-cell-0-/.test(F.buildSymbolSVG()), 'clip paths');
  await sel([0, 1]);
  check('a selection of one clipped and one not: mixed', clip.getAttribute('aria-pressed') === 'mixed', clip.getAttribute('aria-pressed'));
  clip.click(); await w(100);
  check('…a press from mixed clips both', C[0].clip === true && C[1].clip === true && clip.getAttribute('aria-pressed') === 'true', JSON.stringify([C[0].clip, C[1].clip]));
  clip.click(); await w(100);
  check('…and again turns both off', C[0].clip === false && C[1].clip === false, JSON.stringify([C[0].clip, C[1].clip]));
  // Overlap: the Symbol's value goes off, a cell clipped by hand keeps it
  C.forEach(c => delete c.clip); C[2].clip = true; F.state.symbolClipEnabled = true; F.renderSymbol();
  F.state.symbolSelection = new Set(); F.syncFitAnchorUI();   // nothing selected: Overlap is the whole Symbol's (with cells selected it is theirs, Dec 2, 2026)
  set('rg-symbol-overlap', 30); await w(120);
  check('Overlap above 0: the Symbol\\'s Clip goes off, the cell clipped by hand keeps it', !F.state.symbolClipEnabled && C[2].clip === true && !F.cellClips(C[0]) && F.cellClips(C[2]), [F.state.symbolClipEnabled, C[2].clip].join(' / '));
  check('…and Overlap & blend says so', !q('symbol-overlap-clip-note').hidden && /1 cell/.test(q('symbol-overlap-clip-note').textContent), q('symbol-overlap-clip-note').textContent);
  set('rg-symbol-overlap', 0); await w(80);
  // no own clip anywhere: as before
  C.forEach(c => delete c.clip); F.state.symbolClipEnabled = false; F.renderSymbol(); await w(80);
  const strip = s => s.replace(/"exportedAt":"[^"]*"/, '').replace(/(clip-cell|ncut|nwrap|nweave|scut|ncst)-[0-9-]+/g, 'ID');
  { const x = strip(F.buildSymbolSVG()), y = strip(svg0); let k = 0; while (k < x.length && x[k] === y[k]) k++;
    check('no cell.clip: the SVG is byte-identical to the start', x === y, k + ': ' + y.slice(k - 80, k + 40) + ' ||| ' + x.slice(k - 80, k + 40)); }
  F.state.symbolClipEnabled = true; F.renderSymbol(); await w(60);
  check('the Symbol\\'s value still clips the cells without their own', /clip-cell-0-/.test(F.buildSymbolSVG()) && /clip-cell-1-/.test(F.buildSymbolSVG()), 'no clip paths');
  // Undo takes a clip back (a settled edit)
  F.state.symbolClipEnabled = false; F.renderSymbol(); await sel([0]); await w(700);
  clip.click(); await w(800);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', metaKey: true, bubbles: true, cancelable: true })); await w(400);
  check('⌘Z takes the clip back', !F.state.symbolCells[0].clip, JSON.stringify(F.state.symbolCells[0].clip));
  return rows;`);
const fails = rows.filter(x => x.startsWith('✗'));
for (const x of rows) console.log('  ' + x);
const errs = P.errors.filter(e => !/Failed to load resource/.test(e));
if (errs.length) console.log('  console: ' + errs.slice(0, 3).join(' | '));
const ok = !fails.length && !errs.length;
console.log(`\nFVS symbol clip: ${ok ? 'PASS' : 'FAIL'} — ${rows.length} checks${fails.length ? `, ${fails.length} failed` : ''}`);
await P.close(ok ? 0 : 1);
