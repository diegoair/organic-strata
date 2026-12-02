#!/usr/bin/env node
// FVS Symbol › the colours of what a cell holds (Dec 2, 2026 — O-117, docs/FVS-SYMBOL-CONTROL.md): a second Palette strip
// on the content being edited in context. Element in context → its cell (+ Apply to) and the library on Done; a
// Component → its working copy, kept as ‹name› ′; a selection of different contents → every cell by slot. A cell whose
// colours were set here (cell.colorsSet) draws them whatever Keep own colours says. ⌘Z / Undo takes a colour change back
// while the session lasts.
// Usage: node --experimental-websocket --no-warnings scripts/test-fvs-symbol-cell-colour.mjs — exits 1 on a failure.
import { openChrome } from './lib/chrome-page.mjs';

const P = await openChrome({ timeoutMs: 4 * 60 * 1000 });
await P.goto('/fvs/', 'window.__fvs && window.__fvs.isReady');
const rows = await P.ev(`const F = window.__fvs, q = id => document.getElementById(id), w = ms => new Promise(r => setTimeout(r, ms));
  const set = (id, v) => { const e = q(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
  const rows = [], check = (n, ok, got) => rows.push((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' — ' + got));
  const lc = a => (a || []).map(x => String(x).toLowerCase());
  const svg = () => F.buildSymbolSVG().replace(/<metadata>[^<]*<.metadata>/, '');
  const strip = () => q('fvs-palette').__paletteKit;
  const pick = async (k, hex) => { strip().sw.setColor(k, hex); await w(120); };
  const E3 = ['#e01010', '#10a010', '#1010e0'];
  // a saved Element (three inks) and a saved Component
  F.setTier('element'); await w(400);
  set('sel-element-fillmode', 'fill'); await w(80);
  F.state.colors = E3.slice(); F.buildPalette(); await w(100);
  const EN = F.saveElementVariant(0, false, false, '0°', 'Colour el ' + Date.now().toString(36));
  F.setTier('component'); await w(500);
  set('rg-grid-cols', 2); set('rg-grid-rows', 2); await w(200); q('btn-generate').click(); await w(1000);
  F.quickSaveComponentToLibrary(F.state.components[0].id); await w(200);
  const CN = F.getSelectedComponent().savedName, CE = JSON.parse(JSON.stringify(F.LIBRARY.peek()[CN]));
  F.setTier('symbol'); await w(700);
  set('sel-symcanvas-preset', 'Square 1:1'); set('sel-symgrid-gen', 'rectangular'); await w(400);
  set('symgen-cols', 6); set('symgen-rows', 1); await w(450);
  F.state.symbolCells = F.state.symbolCells.map(F.emptySymbolCell);
  [0, 1].forEach(i => F.patchCell(F.state.symbolCells[i], F.railPatch('element', EN)));
  [2, 3, 4].forEach(i => F.patchCell(F.state.symbolCells[i], { ...F.railPatch('component', CN), span: false }));
  F.patchCell(F.state.symbolCells[5], { source: 'seed', seedType: F.state.symbolCells[0].seedType });
  F.state.symbolClipEnabled = false; F.state.symbolOverlap.amount = 0;
  F.state.colors = ['#111111', '#777777']; F.buildPalette(); F.syncColorRuleUI(); F.renderSymbol(); await w(200);
  { const k = q('chk-contents-own'); k.checked = true; k.dispatchEvent(new Event('change', { bubbles: true })); await w(150); }   // a new Symbol starts off (Dec 2, 2026); these cases start from Keep own colours on
  const C = F.state.symbolCells, svg0 = svg();
  check('no cell carries colorsSet before (byte-identical drawing)', C.every(c => !c.colorsSet), 'set');

  // 1 · an Element in context: its colours, This cell only
  F.state.symbolSelection = new Set([0]); F.symbolDoublePress(0); await w(250);
  check('an Element in context shows its Palette strip with its own three colours', q('panel').classList.contains('is-cell-colours') && strip() && strip().o.get().colors.length === 3, !q('panel').classList.contains('is-cell-colours') + ' ' + JSON.stringify(strip() && strip().o.get().colors));
  check('…titled with the Element\\'s name', q('cell-palette-hint').textContent === EN, q('cell-palette-hint').textContent);
  const vis = el => !!el && el.getClientRects().length > 0;
  const secs = [...q('panel').querySelectorAll('.panel-section')].filter(vis).map(x => (x.querySelector('h3') || {}).textContent || '').map(t => t.trim().split(/\\s/)[0]);
  const at = t => secs.indexOf(t);
  check('the column is the Element step\\'s: Layers, Shape, Look, then Palette (and Gradient, Shadow) — only the edit line on top', at('Layers') > -1 && at('Layers') < at('Shape') && at('Shape') < at('Look') && at('Look') < at('Palette') && at('Palette') < at('Gradient'), JSON.stringify(secs));
  check('…the Layers whole: Add layer shows', vis(q('btn-layer-add')), 'hidden');
  check('…Colour by and Paper (the Symbol\\'s) step back', !vis(q('sel-color-rule')) && !vis(q('sw-paper')), 'shown');
  await pick(1, E3[1]);
  check('a colour picked equal to the one drawn sets nothing (no colorsSet)', !C[0].colorsSet, JSON.stringify(C[0].ownColors));
  await pick(1, '#00aa00'); await pick(1, E3[1]);
  check('…changed and changed back: the cell is as it was, flag gone', !C[0].colorsSet && lc(C[0].ownColors).join() === lc(E3).join(), JSON.stringify(C[0].ownColors));
  const nL = () => { const L = (C[0].seedParams || {}).layers; return Array.isArray(L) ? L.length : L && L.items ? L.items.length : 0; }, l0 = nL();
  q('btn-layer-add').click(); await w(200);
  check('Add layer in context adds a layer to the cell\\'s Element', nL() === Math.max(l0, 1) + 1 && nL() > 1, l0 + ' → ' + nL());
  check('…and never a colour to the Symbol\\'s Palette', F.state.colors.length === 2, JSON.stringify(F.state.colors));
  await pick(1, '#00aa00');
  check('a colour changed goes to the edited cell (colour 2), colorsSet', lc(C[0].ownColors)[1] === '#00aa00' && C[0].colorsSet === true, JSON.stringify(C[0].ownColors));
  check('…and to no other cell (This cell)', lc(C[1].ownColors)[1] === E3[1] && !C[1].colorsSet, JSON.stringify(C[1].ownColors));
  const def = Organica.shading.defs('#00aa00', Organica.paletteKit.ctxOf(['#00aa00'], '#ffffff')).soft;
  strip().o.set({ shades: { '#00aa00': def } }, 'shade'); await w(120);
  check('…its Shadow too (ownShades on colour 2)', !!(C[0].ownShades && C[0].ownShades['#00aa00']), JSON.stringify(Object.keys(C[0].ownShades || {})));
  check('the reset is offered', !q('btn-cell-palette-reset').disabled, 'disabled');
  // Every use: the other cell with this Element takes it
  q('seg-edit-scope').querySelector('[data-scope="uses"]').click(); await w(120);
  check('Apply to › Every use: the other cell with that Element takes the colours', lc(C[1].ownColors)[1] === '#00aa00' && C[1].colorsSet === true, JSON.stringify(C[1].ownColors));
  q('seg-edit-scope').querySelector('[data-scope="cell"]').click(); await w(120);
  check('…back to This cell: it is as it was', lc(C[1].ownColors)[1] === E3[1] && !C[1].colorsSet, JSON.stringify(C[1].ownColors));
  const libN = Object.keys(F.ELEMENT_LIB.read()).length;
  q('btn-symbol-edit-done').click(); await w(200);
  check('after Done the Palette strip is the Symbol\\'s again (Colour by back)', lc(strip().o.get().colors).join() === '#111111,#777777' && !q('panel').classList.contains('is-cell-colours') && vis(q('sel-color-rule')), JSON.stringify(strip().o.get().colors));
  const ent = F.ELEMENT_LIB.read()[C[0].elementName];
  check('Done keeps it in the library as a new Element, with the colours and the Shadow', Object.keys(F.ELEMENT_LIB.read()).length === libN + 1 && ent && lc(ent.colors)[1] === '#00aa00' && ent.inkShades && ent.inkShades['#00aa00'], C[0].elementName + ' ' + JSON.stringify(ent && ent.colors));
  check('…the original Element is unchanged', lc(F.ELEMENT_LIB.read()[EN].colors)[1] === E3[1], JSON.stringify(F.ELEMENT_LIB.read()[EN].colors));
  check('…the Symbol\\'s own palette is untouched', lc(F.state.colors).join() === '#111111,#777777', JSON.stringify(F.state.colors));

  // 2 · a Component, two of its three cells selected
  F.state.symbolSelection = new Set([2, 3]); F.symbolDoublePress(2); await w(300);
  check('two cells of a Component: the strip shows its colours', q('panel').classList.contains('is-cell-colours') && JSON.stringify(lc(strip().o.get().colors)) === JSON.stringify(lc(CE.colors)), JSON.stringify(strip() && strip().o.get().colors));
  await pick(0, '#ff8800');
  F.state.symbolSelection = new Set(); F.renderCellPropertiesPanel(); await w(250);
  const nn = C[2].componentName, ne = F.LIBRARY.peek()[nn];
  check('when the selection ends, the Component is kept as ‹name› ′ with the new colour 1', nn !== CN && nn.startsWith(CN) && ne && lc(ne.colors)[0] === '#ff8800', nn + ' ' + JSON.stringify(ne && ne.colors));
  check('…the two selected cells use it, the third keeps the original', C[3].componentName === nn && C[4].componentName === CN && C[2].colorsSet && !C[4].colorsSet, [C[2].componentName, C[3].componentName, C[4].componentName].join(' | '));
  check('…the original entry is unchanged', JSON.stringify(F.LIBRARY.peek()[CN].colors) === JSON.stringify(CE.colors), JSON.stringify(F.LIBRARY.peek()[CN].colors));

  // 3 · a mixed selection: an Element cell, a Component cell, a plain seed
  F.state.symbolSelection = new Set([1, 4, 5]); F.symbolDoublePress(1); await w(300);
  check('a mixed selection opens one strip for all', !!F.symbolRecolour && q('panel').classList.contains('is-cell-colours') && /3 cells · colours/.test(q('symbol-edit-state').textContent), q('symbol-edit-state').textContent);
  await pick(0, '#123456');
  const it4 = () => F.buildSymbolItems().find(x => x.index === 4);
  check('…every cell takes colour 1 by slot (Element, Component, plain seed)', lc(C[1].ownColors)[0] === '#123456' && lc(C[5].ownColors)[0] === '#123456' && lc(it4().nestedColors)[0] === '#123456', JSON.stringify([C[1].ownColors, C[5].ownColors, it4().nestedColors]));
  check('…the Element keeps its other colours in their slots', lc(C[1].ownColors)[1] === lc(strip().o.get().colors)[1 % strip().o.get().colors.length], JSON.stringify(C[1].ownColors));
  F.state.symbolSelection = new Set(); F.renderCellPropertiesPanel(); await w(250);
  check('…when it ends, the Component cell uses a new ‹name› ′', !F.symbolRecolour && C[4].componentName !== CN && lc(F.LIBRARY.peek()[C[4].componentName].colors)[0] === '#123456' && !C[4].colourway, C[4].componentName);

  // 4 · colorsSet wins over Keep own colours off
  const sw = q('chk-contents-own'); sw.checked = false; sw.dispatchEvent(new Event('change', { bubbles: true })); await w(200);
  const i0 = F.buildSymbolItems().find(x => x.index === 0), i2 = F.buildSymbolItems().find(x => x.index === 2);
  check('Keep own colours off: a cell with colours set here keeps them (Element, Component)', lc(i0.inks)[1] === '#00aa00' && lc(i2.nestedColors)[0] === '#ff8800', JSON.stringify([i0.inks, i2.nestedColors]));
  C[0].ownPaper = '#ffffff';   // a saved Element with a white Paper of its own (Diego, Dec 2, 2026: a white box round the edited cell)
  check('…and no Paper of its own under them: the Symbol\\'s Paper shows (no white box)', !F.buildSymbolItems().find(x => x.index === 0).ownPaper, String(F.buildSymbolItems().find(x => x.index === 0).ownPaper));
  // the reset, in context: back to the Symbol's colours
  F.state.symbolSelection = new Set([0]); F.symbolDoublePress(0); await w(250);
  check('the reset reads Use the Symbol\\'s colours with Keep own colours off', q('btn-cell-palette-reset').textContent === 'Use the Symbol’s colours' && !q('btn-cell-palette-reset').disabled, q('btn-cell-palette-reset').textContent);
  q('btn-cell-palette-reset').click(); await w(150);
  const i0b = F.buildSymbolItems().find(x => x.index === 0);
  check('…clicked: the cell takes the Symbol\\'s Palette by slot again', !C[0].colorsSet && lc(i0b.inks)[0] === '#111111', JSON.stringify(i0b.inks));
  // the strip shows the Gradient + Shadow the cell draws: by slot, the Symbol's (Diego, Dec 2, 2026: it said Shadow None)
  F.state.inkShades = { '#111111': Organica.shading.defs('#111111', Organica.paletteKit.ctxOf(['#111111'], '#ffffff')).soft };
  check('…and its strip shows the Symbol\\'s Shadow on that ink', !!(strip().o.get().shades || {})['#111111'], JSON.stringify(Object.keys(strip().o.get().shades || {})));
  F.state.inkShades = {};
  q('btn-symbol-edit-done').click(); await w(150);
  // a flag left from before (Diego, Dec 2, 2026: two light cells), on two cells of one Element: the reset drops it on both
  [0, 1].forEach(i => { C[i].colorsSet = true; C[i].ownColors = E3.slice(); });
  F.state.symbolSelection = new Set([0, 1]); F.symbolDoublePress(0); await w(300);
  check('two cells with an old flag: the reset is offered', !!F.symbolBind && vis(q('btn-cell-palette-reset')) && !q('btn-cell-palette-reset').disabled, !!F.symbolBind + ' ' + q('btn-cell-palette-reset').disabled);
  q('btn-cell-palette-reset').click(); await w(150);
  check('…clicked: neither keeps the flag, both take the Symbol\\'s Palette', !C[0].colorsSet && !C[1].colorsSet && lc(F.buildSymbolItems().find(x => x.index === 1).inks)[0] === '#111111', [C[0].colorsSet, C[1].colorsSet].join());
  // Use their own colours (Diego, Dec 2, 2026): with Keep own colours off, the cells keep their Element's colours
  check('with Keep own colours off the other way shows: Use their own colours', vis(q('btn-cell-palette-own')) && q('btn-cell-palette-own').textContent === 'Use their own colours', q('btn-cell-palette-own').textContent);
  q('btn-cell-palette-own').click(); await w(150);
  const it1 = F.buildSymbolItems().find(x => x.index === 1);
  check('…clicked: both cells keep the Element\\'s own colours (colorsSet), not the Symbol\\'s', C[0].colorsSet && C[1].colorsSet && lc(it1.inks).join() === lc(E3).join(), JSON.stringify(it1.inks));
  F.unbindSelection(); F.state.symbolSelection = new Set(); await w(100);
  // …and on a Component in context
  delete C[2].colorsSet; delete C[2].colourway;
  F.state.symbolSelection = new Set([2]); F.symbolDoublePress(2); await w(300);
  q('btn-cell-palette-own').click(); await w(200);
  const own2 = lc((F.LIBRARY.peek()[C[2].componentName] || {}).colors);
  check('…a Component in context keeps its own colours too', C[2].colorsSet === true && lc(F.buildSymbolItems().find(x => x.index === 2).nestedColors)[0] === own2[0] && own2[0] !== '#111111', JSON.stringify(F.buildSymbolItems().find(x => x.index === 2).nestedColors));
  q('btn-symbol-edit-done').click(); await w(150);
  F.unbindSelection(); F.state.symbolSelection = new Set(); await w(100);
  sw.checked = true; sw.dispatchEvent(new Event('change', { bubbles: true })); await w(150);
  // a new content dropped on a cell coloured here: the flag goes with the old content (Diego, Dec 2, 2026)
  C[3].colorsSet = true; F.patchCell(C[3], F.railPatch('element', EN));
  C[4].colorsSet = true; F.patchCell(C[4], F.railPatch('component', CN));
  check('an Element or a Component dropped on a cell coloured here: the cell follows the Symbol again', !C[3].colorsSet && !C[4].colorsSet, [C[3].colorsSet, C[4].colorsSet].join());
  // Undo of the colours in context (Diego, Dec 2, 2026): ⌘Z / the Symbol's Undo while the session lasts
  const z = async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', metaKey: true, bubbles: true, cancelable: true })); await w(150); };
  const ink = (i, k) => lc(F.buildSymbolItems().find(x => x.index === i).inks)[k];
  await w(700);
  F.state.symbolSelection = new Set([0]); F.symbolDoublePress(0); await w(250);
  const u0 = ink(0, 1), f0 = C[0].colorsSet;
  await pick(1, '#aa5500'); await w(600); await pick(1, '#5500aa'); await w(600);
  check('Undo in context: the Symbol\\'s Undo button is on', !q('btn-board-undo-symbol').disabled, 'disabled');
  await z();
  check('…⌘Z takes back the last colour (the one before it shows, in the cell and in the strip)', ink(0, 1) === '#aa5500' && lc(strip().o.get().colors)[1] === '#aa5500' && !!F.symbolEditing(), ink(0, 1) + ' ' + JSON.stringify(strip().o.get().colors));
  await z();
  check('…again: the cell as it was before the session', ink(0, 1) === u0 && C[0].colorsSet === f0, ink(0, 1) + ' ' + C[0].colorsSet);
  await pick(1, '#101010'); await pick(1, '#202020'); await pick(1, '#303030'); await w(600);
  q('btn-board-undo-symbol').click(); await w(150);
  check('…a burst (a picker dragged) is one step, the Undo button takes it back', ink(0, 1) === u0, ink(0, 1));
  const st0 = JSON.stringify([C[0].ownColors, C[0].colorsSet]);
  check('…no colour step left after taking all back', !F.cellColourCanUndo(), 'left');
  q('btn-cell-palette-reset').click(); await w(600);
  const can = F.cellColourCanUndo(); await z();
  check('…the reset is a step too: ⌘Z puts the cell as before it', can && JSON.stringify([C[0].ownColors, C[0].colorsSet]) === st0 && !F.cellColourCanUndo(), can + ' ' + JSON.stringify([C[0].ownColors, C[0].colorsSet]) + ' vs ' + st0);
  q('btn-symbol-edit-done').click(); await w(200);
  // a Component in context
  F.state.symbolSelection = new Set([2]); F.symbolDoublePress(2); await w(300);
  const nc = () => lc(F.buildSymbolItems().find(x => x.index === 2).nestedColors)[0], c0 = nc();
  await pick(0, '#0f0f0f'); await w(600);
  check('a Component in context: the colour shows', nc() === '#0f0f0f', nc());
  await z();
  check('…⌘Z gives its colour back (the cell and the working copy)', nc() === c0 && lc(strip().o.get().colors)[0] === c0, nc() + ' ' + c0);
  q('btn-symbol-edit-done').click(); await w(200);
  F.state.symbolSelection = new Set(); F.renderCellPropertiesPanel(); await w(200);
  // a mixed selection
  F.state.symbolSelection = new Set([1, 4, 5]); F.symbolDoublePress(1); await w(300);
  const m1 = ink(1, 0), m5 = ink(5, 0);
  await pick(0, '#654321'); await w(600);
  check('a mixed selection: the colour on every cell', ink(1, 0) === '#654321' && ink(5, 0) === '#654321', ink(1, 0) + ' ' + ink(5, 0));
  await z();
  check('…⌘Z: every cell as it was', ink(1, 0) === m1 && ink(5, 0) === m5 && !!F.symbolRecolour, ink(1, 0) + ' ' + ink(5, 0));
  F.state.symbolSelection = new Set(); F.renderCellPropertiesPanel(); await w(250);
  check('…the session over: no colour step left in the Undo', !F.cellColourCanUndo(), 'left');
  // a new Symbol starts with its contents in the Symbol's Palette (Keep own colours off — Diego, Dec 2, 2026)
  q('btn-board-new-symbol').click(); await w(700);
  check('New symbol: Keep own colours starts off (the Symbol\\'s colours)', F.state.colorRule.contents === 'slot' && !q('chk-contents-own').checked && F.state.symbolSlotDefault === true, JSON.stringify(F.state.colorRule));
  // elsewhere the section hides
  F.setTier('element'); await w(400);
  check('the section hides on the Element step', !q('panel').classList.contains('is-cell-colours'), 'shown');
  return rows;`);
const errs = P.errors.filter(e => !/supabase|Failed to fetch|net::/i.test(String(e)));
if (errs.length) rows.push('✗ page errors — ' + errs.slice(0, 3).join(' | '));
console.log(rows.join('\n'));
const bad = rows.filter(r => r.startsWith('✗')).length;
console.log(bad ? `FVS symbol cell colour: FAIL — ${bad} of ${rows.length}` : `FVS symbol cell colour: PASS — ${rows.length} checks`);
await P.close(bad ? 1 : 0);   // close() exits the process: the code goes with it
