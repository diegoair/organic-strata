#!/usr/bin/env node
// FVS Symbol › front / back (Dec 1, 2026 — docs/FVS-SYMBOL-CONTROL.md §1): the selected cells' own order (`z`), Bring
// forward / Send backward in Selection › Transform and ⌥↑ / ⌥↓, through the same planCellOrder as Component Edit. Where two
// contents overlap the one in front is drawn last — in the SVG and in the PNG —; Multiply turns the buttons off (the order
// changes nothing), Paper under says the Paper stays under; a Symbol with no own order draws byte-identical; Suggest keeps
// the order by place (Q2); ⌘Z takes it back.
// Usage: node --experimental-websocket --no-warnings scripts/test-fvs-symbol-order.mjs — exits 1 on a failure.
import { openChrome } from './lib/chrome-page.mjs';

const P = await openChrome({ timeoutMs: 4 * 60 * 1000 });
await P.goto('/fvs/', 'window.__fvs && window.__fvs.isReady');
const rows = await P.ev(`const F = window.__fvs, q = id => document.getElementById(id), w = ms => new Promise(r => setTimeout(r, ms));
  const set = (id, v) => { const e = q(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
  const rows = [], check = (n, ok, got) => rows.push((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' — ' + got));
  const key = (k, alt) => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, altKey: !!alt, bubbles: true, cancelable: true }));
  // a filled Element, a Symbol whose first three cells are: red · blue · green, grown 60 % so neighbours overlap
  F.setTier('element'); await w(400);
  set('sel-element-fillmode', 'fill'); await w(80);
  const nm = F.saveElementVariant(0, false, false, '0°', 'Order test ' + Date.now().toString(36));
  F.setTier('symbol'); await w(700);
  set('sel-symcanvas-preset', 'Square 1:1'); set('sel-symgrid-gen', 'rectangular'); await w(400);
  set('symgen-cols', 3); set('symgen-rows', 1); await w(450);
  F.state.symbolCells = F.state.symbolCells.map(F.emptySymbolCell);
  const C = F.state.symbolCells;
  ['#ff0000', '#0000ff', '#00ff00'].forEach((col, i) => { F.patchCell(C[i], F.railPatch('element', nm)); C[i].color = col; });
  F.state.symbolClipEnabled = false; F.state.symbolOverlap.amount = 60; F.state.symbolOverlap.blend = 'normal';
  F.renderSymbol(); await w(200);
  const svg0 = F.buildSymbolSVG();
  const domOrder = () => [...q('symbol-frame').querySelectorAll('[data-cell-index]')].map(g => +g.getAttribute('data-cell-index')).filter((v, k, a) => a.indexOf(v) === k).join(',');
  // the pixel on the border of cells 0 and 1, from the PNG's own drawer
  const probe = () => {
    const grid = F.getSymbolGrid(), fr = F.symbolFrame(grid), b = document.createElement('canvas'); b.width = fr.w; b.height = fr.h;
    F.drawSymbolCanvas(b.getContext('2d'));
    const it = F.buildSymbolItems(), a = it.find(x => x.index === 0), c = it.find(x => x.index === 1);
    const d = b.getContext('2d').getImageData(Math.round((a.cx + c.cx) / 2), Math.round(a.cy), 1, 1).data;
    return d[0] > 200 && d[2] < 60 ? 'red' : d[2] > 200 && d[0] < 60 ? 'blue' : d[0] + ',' + d[1] + ',' + d[2];
  };
  check('no own order: reading order, the later cell on top (DOM and PNG)', domOrder().startsWith('0,1,2') && probe() === 'blue', domOrder() + ' / ' + probe());

  // select cell 0, open the Selection section
  F.state.symbolSelection = new Set([0]); F.state.selOpen = true; F.renderCellPropertiesPanel(); F.renderSelectionPanel(); await w(80);
  check('the row shows in Selection, as icons (Dec 1, 2026)', !q('row-sel-order').hidden && q('sel-transform-icons').contains(q('row-sel-order')) && !!q('btn-sel-forward').querySelector('svg[data-icon="bring-forward"]') && !!q('btn-sel-backward').querySelector('svg[data-icon="send-backward"]') && q('btn-sel-forward').getAttribute('aria-label') === 'Bring forward', 'icons');
  check('the first cell, no order yet: both on (ties go by reading order, as in Component Edit)', !q('btn-sel-forward').disabled && !q('btn-sel-backward').disabled, [q('btn-sel-forward').disabled, q('btn-sel-backward').disabled].join(' / '));
  check('Normal: no hint', q('sel-order-hint').hidden, q('sel-order-hint').textContent);
  q('btn-sel-forward').click(); await w(120);
  check('Bring forward: the cell gets an order over every other cell', C[0].z === 1 && !C[1].z && !C[2].z, JSON.stringify(C.map(c => c.z)));
  check('…it is drawn last (DOM) and covers its neighbour in the PNG', domOrder().startsWith('1,2,0') && probe() === 'red', domOrder() + ' / ' + probe());
  check('…Bring forward is off now, Send backward on', q('btn-sel-forward').disabled && !q('btn-sel-backward').disabled, [q('btn-sel-forward').disabled, q('btn-sel-backward').disabled].join(' / '));
  // ⌥↓ sends it back
  key('ArrowDown', true); await w(120);
  check('⌥↓: Send backward — under every other cell', C[0].z === -1 && domOrder().startsWith('0,1,2'), JSON.stringify(C.map(c => c.z)) + ' / ' + domOrder());
  key('ArrowDown', true); await w(80);
  check('…again: nothing to do, nothing changes', C[0].z === -1, C[0].z);
  // two picked keep their order among themselves
  F.state.symbolSelection = new Set([0, 1]); F.renderSelectionPanel(); await w(50);
  key('ArrowUp', true); await w(120);
  check('two picked: both over the third, in their own order', C[0].z < C[1].z && C[0].z > (C[2].z || 0), JSON.stringify(C.map(c => c.z)));
  // a locked cell keeps its own
  F.state.symbolSelection = new Set([2]); C[2].locked = true; F.renderSelectionPanel(); await w(50);
  const z2 = C[2].z; q('btn-sel-forward').click(); await w(80);
  check('a locked cell keeps its order', C[2].z === z2, C[2].z);
  C[2].locked = false;
  // an empty cell does not take part
  F.state.symbolSelection = new Set([0]); F.renderSelectionPanel();
  // Multiply: both off, the hint says why
  F.state.symbolOverlap.blend = 'multiply'; F.renderSymbol(); F.renderSelectionPanel(); await w(80);
  check('Multiply: both buttons off, the hint says the order changes nothing', q('btn-sel-forward').disabled && q('btn-sel-backward').disabled && !q('sel-order-hint').hidden && /Multiply/.test(q('sel-order-hint').textContent), q('sel-order-hint').textContent);
  const zm = JSON.stringify(C.map(c => c.z)); key('ArrowUp', true); await w(60);
  check('…and ⌥↑ does nothing there', JSON.stringify(C.map(c => c.z)) === zm, JSON.stringify(C.map(c => c.z)));
  // Paper under: the hint only with a Component in the Symbol (none here)
  F.state.symbolOverlap.blend = 'under'; F.renderSymbol(); F.renderSelectionPanel(); await w(80);
  check('Paper under with no Component: no hint', q('sel-order-hint').hidden, q('sel-order-hint').textContent);
  // Suggest keeps the order by place (Q2)
  const prev = C.map(c => ({ ...c }));
  const out = F.cellsFromCand([{ name: 'X', r: 90, fh: false }, { name: 'Y', r: 0, fh: true }, { name: 'X', r: 0, fh: false }], 'contain', prev, null, { X: { ...prev[1] } });
  check('Suggest: each place keeps its order, whatever lands there', out.every((c, i) => (c.z || 0) === (prev[i].z || 0)), JSON.stringify(out.map(c => c.z)) + ' vs ' + JSON.stringify(prev.map(c => c.z)));
  // no own order left: byte-identical to before
  C.forEach(c => delete c.z); F.state.symbolOverlap.blend = 'normal'; F.renderSymbol(); await w(80);
  const strip = s => s.replace(/"exportedAt":"[^"]*"/, '').replace(/(clip-cell|ncut|nwrap|nweave|scut|ncst)-[0-9-]+/g, 'ID');
  { const x = strip(F.buildSymbolSVG()), y = strip(svg0); let k = 0; while (k < x.length && x[k] === y[k]) k++;
    check('no own order: the SVG is byte-identical to the start', x === y, k + ': ' + y.slice(k - 60, k + 60) + ' ||| ' + x.slice(k - 60, k + 60)); }
  // ⌘Z takes an order back (a settled edit)
  F.state.symbolSelection = new Set([0]); F.renderSelectionPanel(); await w(700);
  q('btn-sel-forward').click(); await w(800);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', metaKey: true, bubbles: true, cancelable: true })); await w(400);
  check('⌘Z takes the order back', !F.state.symbolCells[0].z, JSON.stringify(F.state.symbolCells.map(c => c.z)));
  return rows;`);
const fails = rows.filter(x => x.startsWith('✗'));
for (const x of rows) console.log('  ' + x);
const errs = P.errors.filter(e => !/Failed to load resource/.test(e));
if (errs.length) console.log('  console: ' + errs.slice(0, 3).join(' | '));
const ok = !fails.length && !errs.length;
console.log(`\nFVS symbol order: ${ok ? 'PASS' : 'FAIL'} — ${rows.length} checks${fails.length ? `, ${fails.length} failed` : ''}`);
await P.close(ok ? 0 : 1);
