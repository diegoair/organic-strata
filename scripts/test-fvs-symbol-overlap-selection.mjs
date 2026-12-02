#!/usr/bin/env node
// FVS Symbol › Overlap & blend per selection (Diego, Dec 2, 2026: "when no cell is selected it works on the whole Symbol,
// when one or more cells are selected only on the selected cells"): `cell.overlap` / `cell.blend`, absent = the Symbol's.
// Usage: node --experimental-websocket --no-warnings scripts/test-fvs-symbol-overlap-selection.mjs — exits 1 on a failure.
import { openChrome } from './lib/chrome-page.mjs';

const P = await openChrome({ timeoutMs: 4 * 60 * 1000 });
await P.goto('/fvs/', 'window.__fvs && window.__fvs.isReady');
const rows = await P.ev(`const F = window.__fvs, q = id => document.getElementById(id), w = ms => new Promise(r => setTimeout(r, ms));
  const set = (id, v) => { const e = q(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
  const rows = [], check = (n, ok, got) => rows.push((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' — ' + got));
  const svg = () => F.buildSymbolSVG().replace(/<metadata>[^<]*<.metadata>/, '').replace(/(clip|mclip|nwrap|wm)-[^"\\\\)]*/g, 'id');
  const select = async ix => { F.state.symbolSelection = new Set(ix); F.syncFitAnchorUI(); await w(60); };
  const item = i => F.buildSymbolItems().find(x => x && x.index === i);
  // a 3 × 1 Symbol of one saved Element
  F.setTier('element'); await w(400);
  set('sel-element-fillmode', 'fill'); await w(80);
  const EN = F.saveElementVariant(0, false, false, '0°', 'Overlap el ' + Date.now().toString(36));
  F.setTier('symbol'); await w(700);
  set('sel-symcanvas-preset', 'Square 1:1'); set('sel-symgrid-gen', 'rectangular'); await w(400);
  set('symgen-cols', 3); set('symgen-rows', 1); await w(450);
  F.state.symbolCells = F.state.symbolCells.map(F.emptySymbolCell);
  [0, 1, 2].forEach(i => F.patchCell(F.state.symbolCells[i], F.railPatch('element', EN)));
  F.state.symbolClipEnabled = false; F.state.symbolOverlap = { amount: 0, blend: 'under', drawnBy: 'nearest' };
  await select([]); F.renderSymbol(); await w(200);
  const C = F.state.symbolCells, svg0 = svg(), s0 = item(0).scaleX;

  // 1 · nothing selected: the whole Symbol, as before
  check('no selection: no hint, no reset', q('symbol-overlap-hint').textContent === '' && q('symbol-overlap-reset-row').hidden, q('symbol-overlap-hint').textContent);
  set('rg-symbol-overlap', 30); await w(100);
  check('…Overlap writes the Symbol\\'s value, no cell\\'s own', F.state.symbolOverlap.amount === 30 && C.every(c => c.overlap == null) && Math.abs(item(0).scaleX / s0 - 1.3) < 1e-6, F.state.symbolOverlap.amount + ' ' + item(0).scaleX / s0);
  set('rg-symbol-overlap', 0); await w(100);
  check('…back to 0: the drawing as before', svg() === svg0, 'differs');

  // 2 · one or more cells selected: only those
  await select([1, 2]);
  check('two cells selected: the hint names them, the reset shows (off: nothing of their own)', q('symbol-overlap-hint').textContent === '2 selected cells' && !q('symbol-overlap-reset-row').hidden && q('btn-symbol-overlap-reset').disabled, q('symbol-overlap-hint').textContent);
  check('…Shared cells and Drawn by are the whole Symbol\\'s', q('sel-symbol-blend').querySelector('option[value="shared"]').disabled && q('symbol-drawnby-row').hidden, 'enabled');
  set('rg-symbol-overlap', 40); await w(100);
  check('Overlap on the selection: the two cells grow, the third and the Symbol\\'s value do not', C[1].overlap === 40 && C[2].overlap === 40 && C[0].overlap == null && F.state.symbolOverlap.amount === 0
    && Math.abs(item(1).scaleX / s0 - 1.4) < 1e-6 && Math.abs(item(0).scaleX - s0) < 1e-9, [C[0].overlap, C[1].overlap, F.state.symbolOverlap.amount, item(1).scaleX / s0].join());
  set('sel-symbol-blend', 'multiply'); await w(100);
  const sv = F.buildSymbolSVG(), cellG = i => (sv.split('data-cell-index="' + i + '"')[1] || '').split('data-cell-index=')[0];
  check('Blend on the selection: the two cells multiply, the third not', C[1].blend === 'multiply' && C[2].blend === 'multiply' && !C[0].blend && F.state.symbolOverlap.blend === 'under'
    && /mix-blend-mode:multiply/.test(cellG(1)) && !/mix-blend-mode:multiply/.test(cellG(0)), [C[0].blend, C[1].blend, F.state.symbolOverlap.blend].join());
  check('…the reset is offered', !q('btn-symbol-overlap-reset').disabled, 'disabled');
  let threw = ''; try { F.renderSymbol(); } catch (e) { threw = e.message; }
  check('…the canvas draws it (preview / PNG)', !threw, threw);

  // 3 · a selection with different values reads Mixed
  await select([0, 1]);
  check('cells that differ: Overlap reads Mixed, Blend Mixed', q('v-symbol-overlap').textContent === 'Mixed' && q('rg-symbol-overlap').getAttribute('aria-valuetext') === 'Mixed' && q('sel-symbol-blend').value === '__mixed', q('v-symbol-overlap').textContent + ' ' + q('sel-symbol-blend').value);
  set('sel-symbol-blend', 'normal'); await w(100);
  check('…a pick writes it to both', C[0].blend === 'normal' && C[1].blend === 'normal' && C[2].blend === 'multiply', [C[0].blend, C[1].blend, C[2].blend].join());

  // 4 · the reset gives the cells the Symbol's values back
  await select([0, 1, 2]);
  q('btn-symbol-overlap-reset').click(); await w(100);
  check('Use the Symbol\\'s overlap & blend: no cell keeps its own', C.every(c => c.overlap == null && !c.blend) && q('btn-symbol-overlap-reset').disabled, JSON.stringify(C.map(c => [c.overlap, c.blend])));
  check('…the drawing is the one before, byte for byte', svg() === svg0, 'differs');

  // 5 · a Clip to cell on by default does not cut the selection's overlap away; one set by hand stays
  F.state.symbolClipEnabled = true; C[2].clip = true;
  await select([1, 2]);
  set('rg-symbol-overlap', 20); await w(100);
  check('Overlap on cells clipped by default: their Clip goes off, one set by hand stays', C[1].clip === false && C[2].clip === true && F.state.symbolClipEnabled === true, [C[1].clip, C[2].clip].join());
  check('…the note counts the selected cell still clipped', /for 1 cell/.test(q('symbol-overlap-clip-note').textContent), q('symbol-overlap-clip-note').textContent);
  q('btn-symbol-overlap-reset').click(); await w(100);
  check('…the reset gives back the Clip Overlap turned off, the one set by hand stays', C[1].clip == null && !C[1].clipByOverlap && F.cellClips(C[1]) && C[2].clip === true, [C[1].clip, C[2].clip].join());

  // 6 · back to no selection: the section is the Symbol's again
  await select([]);
  check('selection ends: the hint and the reset go, the range shows the Symbol\\'s value', q('symbol-overlap-hint').textContent === '' && q('symbol-overlap-reset-row').hidden && q('v-symbol-overlap').textContent === '0%', q('v-symbol-overlap').textContent);
  return rows;`);
const errs = P.errors.filter(e => !/supabase|Failed to fetch|net::/i.test(String(e)));
if (errs.length) rows.push('✗ page errors — ' + errs.slice(0, 3).join(' | '));
console.log(rows.join('\n'));
const bad = rows.filter(r => r.startsWith('✗')).length;
console.log(bad ? `FVS symbol overlap selection: FAIL — ${bad} of ${rows.length}` : `FVS symbol overlap selection: PASS — ${rows.length} checks`);
await P.close(bad ? 1 : 0);   // close() exits the process: the code goes with it
