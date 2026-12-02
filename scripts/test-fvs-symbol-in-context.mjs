#!/usr/bin/env node
// FVS Symbol › edit in context (Nov 30, 2026 — docs/FVS-IN-CONTEXT.md, step 1): a double press on a Symbol cell that holds
// an Element (or on an empty one) edits it in the cell — the other cells dim, the panel is the cell's Shape + Look & place,
// each edit redraws the cell only. Done / Esc / a press outside / another step end it: an Element that changed is kept in
// the Element library (‹name› ′, then that same entry on the next edit), the Element step's Element is untouched.
// Usage: node --experimental-websocket --no-warnings scripts/test-fvs-symbol-in-context.mjs — exits 1 on a failure.
import { openChrome } from './lib/chrome-page.mjs';

const P = await openChrome({ timeoutMs: 4 * 60 * 1000 });
await P.goto('/fvs/', 'window.__fvs && window.__fvs.isReady');
const rows = await P.ev(`const F = window.__fvs, q = id => document.getElementById(id), w = ms => new Promise(r => setTimeout(r, ms));
  const set = (id, v) => { const e = q(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
  const rows = [], check = (n, ok, got) => rows.push((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' — ' + got));
  const press = async (i, detail, mods) => {
    const g = q('symbol-frame').querySelector('[data-cell-index="' + i + '"]'), r = g.getBoundingClientRect();
    const o = { bubbles: true, cancelable: true, button: 0, detail, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, ...(mods || {}) };
    g.dispatchEvent(new MouseEvent('mousedown', o)); g.dispatchEvent(new MouseEvent('mouseup', o)); await w(80);
  };
  const dbl = async i => { await press(i, 1); await press(i, 2); };
  const lib = () => Object.keys(F.ELEMENT_LIB.read());
  const editing = () => !!F.symbolEdit;
  // a saved Element, a 3 × 1 Symbol: Element · Element · empty
  F.setTier('element'); await w(400);
  set('rg-arc-sweep', 90); await w(100);
  const elBefore = F.state.elements.find(e => e.id === F.state.activeElement);
  const nm = F.saveElementVariant(0, false, false, '0°', 'Test arc ' + Date.now().toString(36));
  F.setTier('symbol'); await w(700);
  set('sel-symcanvas-preset', 'Square 1:1'); set('sel-symgrid-gen', 'rectangular'); await w(400);
  set('symgen-cols', 3); set('symgen-rows', 1); await w(450);
  F.state.symbolCells = F.state.symbolCells.map(F.emptySymbolCell);
  [0, 1].forEach(i => F.patchCell(F.state.symbolCells[i], F.railPatch('element', nm)));
  F.state.symbolCells[0].seedParams.arcSweep = 180;
  F.renderSymbol(); await w(200);
  const panelSweep0 = F.seedForSnapshot().arcSweep, styleBefore = q('sel-element-fillmode').value;

  // enter
  await dbl(0);
  check('a double press on an Element cell edits it in context', editing() && F.symbolEdit.index === 0, JSON.stringify(F.symbolEdit));
  check('…the Element panel shows, the Symbol panel and floatbar step back', document.querySelector('.tier-block[data-tier="element"]').classList.contains('active') && !q('fb-symbol-edit-actions').hidden && q('fb-symbol-actions').hidden, 'panel / floatbar');
  check('…the panel holds the cell\\'s own Element', F.seedForSnapshot().arcSweep === 180, F.seedForSnapshot().arcSweep);
  await w(400);
  const op = i => +getComputedStyle(q('symbol-frame').querySelector('[data-cell-index="' + i + '"]')).opacity;
  check('…the other cells dim, the edited one does not', op(1) < 0.5 && op(0) === 1, [op(0), op(1)].join(' / '));
  check('…the panel says which cell it edits', !q('symbol-edit-state-section').hidden && /· editing/.test(q('symbol-edit-state').textContent), q('symbol-edit-state').textContent);
  check('…with an outline on the edited cell', !!q('symbol-frame').querySelector('.sym-cell-edit-outline'), 'none');
  // edit
  set('rg-arc-sweep', 270); set('sel-element-fillmode', 'stroke'); await w(150);
  const c = F.state.symbolCells;
  check('an edit goes to the edited cell', c[0].seedParams.arcSweep === 270 && c[0].ownAppearance && c[0].ownAppearance.fillMode === 'stroke', JSON.stringify([c[0].seedParams.arcSweep, c[0].ownAppearance && c[0].ownAppearance.fillMode]));
  check('…and to no other cell', c[1].seedParams.arcSweep === 90 && (!c[1].ownAppearance || c[1].ownAppearance.fillMode !== 'stroke'), JSON.stringify([c[1].seedParams.arcSweep, c[1].ownAppearance]));
  check('…the other cells keep the Element\\'s look meanwhile', F.getElementAppearance().fillMode === styleBefore, F.getElementAppearance().fillMode);
  // Delete while editing must not empty the cell
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true })); await w(50);
  check('Delete waits while the edit lasts', c[0].source === 'seed', c[0].source);
  // Done
  const n0 = lib().length;
  q('btn-symbol-edit-done').click(); await w(150);
  const n1 = lib();
  check('Done ends it', !editing() && !q('symbol-frame').classList.contains('is-cell-editing') && !q('fb-symbol-actions').hidden, 'still editing');
  check('…the edited Element is kept in the library as ' + nm + '′', n1.length === n0 + 1 && n1.includes(nm + '′') && c[0].elementName === nm + '′', JSON.stringify(n1.slice(-2)) + ' / ' + c[0].elementName);
  check('…with its edit', F.ELEMENT_LIB.read()[nm + '′'].seed.arcSweep === 270, F.ELEMENT_LIB.read()[nm + '′'].seed.arcSweep);
  check('…the cell is let go: no selection, the Symbol\\'s own panel is back (Diego, Dec 1, 2026)', !F.state.symbolSelection.size && !F.symbolBind && !document.querySelector('.tier-block[data-tier="element"]').classList.contains('active') && document.querySelector('.tier-block[data-tier="symbol"]').classList.contains('active'), F.state.symbolSelection.size + ' / ' + !!F.symbolBind);
  F.state.symbolSelection = new Set(); F.renderCellPropertiesPanel(); await w(50);
  check('…the panel is the Element step\\'s Element again', F.seedForSnapshot().arcSweep === panelSweep0 && q('sel-element-fillmode').value === styleBefore, [F.seedForSnapshot().arcSweep, q('sel-element-fillmode').value].join(' / '));
  const elNow = F.state.elements.find(e => e.id === F.state.activeElement);
  check('…and the Element step\\'s Element was never touched', JSON.stringify(elNow.seed) === JSON.stringify(elBefore.seed), 'changed');
  check('…the cell keeps its edit', c[0].seedParams.arcSweep === 270, c[0].seedParams.arcSweep);
  // the same cell again: Esc keeps it in the same entry
  await dbl(0); set('rg-arc-sweep', 200); await w(100);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await w(150);
  check('Esc ends it; a second edit updates the entry this cell made', !editing() && lib().length === n0 + 1 && F.ELEMENT_LIB.read()[nm + '′'].seed.arcSweep === 200, lib().length + ' / ' + F.ELEMENT_LIB.read()[nm + '′'].seed.arcSweep);
  // no change, no entry
  await dbl(1); q('btn-symbol-edit-done').click(); await w(100);
  check('an edit that changed nothing keeps nothing', lib().length === n0 + 1, lib().length);
  // an empty cell
  await dbl(2);
  check('a double press on an empty cell edits a new Element there', editing() && F.symbolEdit.index === 2, JSON.stringify(F.symbolEdit));
  set('rg-arc-sweep', 120); await w(100);
  check('…the empty cell takes the Element', c[2].source === 'seed' && c[2].seedParams.arcSweep === 120, c[2].source);
  await press(1, 1); await w(100);
  check('a press outside the edited cell ends it and keeps the new Element', !editing() && lib().length === n0 + 2, lib().length);
  // another step ends it
  await dbl(0); set('rg-arc-sweep', 300); await w(80);
  F.setTier('element'); await w(300);
  check('another step ends it (kept, the panel put back)', !editing() && F.seedForSnapshot().arcSweep === panelSweep0 && F.ELEMENT_LIB.read()[nm + '′'].seed.arcSweep === 300, [editing(), F.seedForSnapshot().arcSweep].join(' / '));
  F.setTier('symbol'); await w(500);
  // a locked cell does not open
  c[1].locked = true; F.renderSymbolCanvasOnly(); await dbl(1);
  check('a locked cell does not open', !editing(), 'opened');
  c[1].locked = false;

  // ── a Component cell (step 2) ──
  F.setTier('component'); await w(500);
  set('rg-grid-cols', 2); set('rg-grid-rows', 2); await w(200); q('btn-generate').click(); await w(1000);
  F.quickSaveComponentToLibrary(F.state.components[0].id); await w(200);
  const CN = F.getSelectedComponent().savedName;
  F.setTier('symbol'); await w(600);
  F.state.symbolCells = F.state.symbolCells.map(F.emptySymbolCell);
  [0, 1].forEach(i => F.patchCell(F.state.symbolCells[i], { ...F.railPatch('component', CN), span: false }));
  F.renderSymbol(); await w(200);
  const savedBefore = JSON.stringify(F.LIBRARY.read()[CN]), nLib = Object.keys(F.LIBRARY.read()).length;
  const pressInner = async (k, mods) => {
    const t = q('symbol-frame').querySelector('.sce-inner[data-inner-index="' + k + '"]'), r = t.getBoundingClientRect();
    const o = { bubbles: true, cancelable: true, button: 0, detail: 1, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, ...(mods || {}) };
    t.dispatchEvent(new MouseEvent('mousedown', o)); t.dispatchEvent(new MouseEvent('mouseup', o)); await w(80);
  };
  const S = () => F.symbolEdit;
  await press(0, 1);
  check('selecting a Component cell keeps the Symbol\\'s own panel (Dec 1, 2026: only a double press opens it)', !editing() && q('sce-cell-section').hidden, JSON.stringify(S() && [S().kind, S().soft]));
  await press(0, 2);
  check('a double press on the one cell edits it in context (dim, Done)', editing() && !S().soft && q('symbol-frame').classList.contains('is-cell-editing'), JSON.stringify(S() && [S().kind, S().soft]));
  q('btn-symbol-edit-done').click(); await w(120);
  const openComp = async () => { F.state.symbolSelection = new Set([0, 1]); F.renderCellPropertiesPanel(); await w(60); await press(0, 1); await press(0, 2); };
  await openComp();
  check('two cells of it selected, a double press opens its panel on them, no dim and no Done', editing() && S().kind === 'component' && S().soft && !q('symbol-frame').classList.contains('is-cell-editing') && q('fb-symbol-edit-actions').hidden, JSON.stringify(S() && [S().kind, S().soft]));
  check('…its cells take clicks on the sheet', q('symbol-frame').querySelectorAll('.sce-inner').length === 4, q('symbol-frame').querySelectorAll('.sce-inner').length);
  check('…the Palette and its shading show the Component\\'s colours, not the Symbol\\'s (Dec 2, 2026)', q('panel').classList.contains('is-cell-colours') && getComputedStyle(q('fvs-shade')).display !== 'none' && q('sel-color-rule').getClientRects().length === 0, getComputedStyle(q('fvs-shade')).display);
  await pressInner(0);
  check('a press on one of its cells picks it: its Cell properties and, below, the Element panel on its shape (Dec 1, 2026)', [...S().picked].join() === '0' && !q('sce-cell-props').hidden && S().shaping && document.querySelector('.tier-block[data-tier="element"]').classList.contains('is-ce-shaping') && q('sce-btn-cellprop-editshape').hidden, [[...S().picked].join(), S().shaping].join(' / '));
  const fh0 = !!S().work.component.cells[0].flipH;
  q('sce-btn-cellprop-fliph').click(); await w(80);
  check('a Cell properties edit goes to the Component\\'s cell', !!S().work.component.cells[0].flipH === !fh0 && S().dirty, String(S().work.component.cells[0].flipH));
  check('…and shows in every cell of the Symbol that draws it', (() => { const its = F.buildSymbolItems().filter(it => it.type === 'component'), k = its.map(it => it.nestedItems.filter(n => !!n.flipH).length); return its.length === 2 && k[0] === k[1] && k[0] === F.symbolEdit.work.component.cells.filter(x => !!x.flipH).length; })(), 'cells differ');
  check('…the Cell properties stay above the Element panel', !q('sce-cell-section').hidden, 'hidden');
  set('rg-element-scale', 70); await w(80);
  check('…an Element edit goes to that cell\\'s own shape', !!S().work.component.cells[0].content && !S().work.component.cells[1].content, JSON.stringify(Object.keys(S().work.component.cells[0])));
  await pressInner(1);
  check('a press on another of its cells: its properties and its own shape', S().shaping && !q('sce-cell-section').hidden && [...S().picked].join() === '1' && !S().work.component.cells[1].content, [S().shaping, [...S().picked]].join(' / '));
  await press(2, 1); await w(100);
  const NN = F.state.symbolCells[0].componentName;
  check('selecting another cell ends it: the edited Component is kept as a new entry, ' + CN + ' ′', NN === CN + ' ′' && !!F.LIBRARY.read()[NN] && Object.keys(F.LIBRARY.read()).length === nLib + 1, NN);
  check('…every cell of this Symbol that drew it draws the new one', F.state.symbolCells[1].componentName === NN, F.state.symbolCells[1].componentName);
  check('…the saved original is unchanged', JSON.stringify(F.LIBRARY.read()[CN]) === savedBefore, 'changed');
  check('…the new one has the edit', !!F.LIBRARY.read()[NN].component.cells[0].flipH === !fh0 && !!F.LIBRARY.read()[NN].component.cells[0].content, 'missing');
  check('…the panel is the Element step\\'s Element again', F.seedForSnapshot().arcSweep === panelSweep0 && !editing(), F.seedForSnapshot().arcSweep);
  await openComp(); await pressInner(1); q('sce-btn-cellprop-flipv').click(); await w(60);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await w(100);
  check('Esc is the selection\\'s: the panel follows it', (editing() && F.symbolEdit.soft && F.state.symbolSelection.size > 0) || (!editing() && !F.state.symbolSelection.size), [editing(), F.state.symbolSelection.size].join(' / '));
  await press(2, 1); await w(100);
  check('…and a press elsewhere ends it', !editing(), 'still editing');
  check('a second edit updates the entry this Symbol made', F.state.symbolCells[0].componentName === NN && Object.keys(F.LIBRARY.read()).length === nLib + 1 && !!F.LIBRARY.read()[NN].component.cells[1].flipV, F.state.symbolCells[0].componentName);

  // ── Look (step 3): Style and stroke width on the selected cells' own copy; Edit shape… opens the mode ──
  F.state.symbolCells = F.state.symbolCells.map(F.emptySymbolCell);
  [0, 1].forEach(i => F.patchCell(F.state.symbolCells[i], F.railPatch('element', nm)));
  F.patchCell(F.state.symbolCells[2], { ...F.railPatch('component', NN), span: false });
  F.renderSymbol(); await w(150);
  F.state.symbolSelection = new Set([0, 2]); F.renderCellPropertiesPanel(); await w(50);
  set('sel-cell-style', 'stroke'); await w(80);
  const C2 = F.state.symbolCells;
  check('Look › Style writes the selected cells only', C2[0].appearancePatch && C2[0].appearancePatch.fillMode === 'stroke' && C2[2].appearancePatch && C2[2].appearancePatch.fillMode === 'stroke' && !C2[1].appearancePatch, JSON.stringify([C2[0].appearancePatch, C2[1].appearancePatch]));
  check('…Stroke width shows with Stroke', !q('row-cell-strokew').hidden, 'hidden');
  set('rg-cell-strokew', 9); await w(80);
  check('…and is written', C2[0].appearancePatch.strokeW === 9 && C2[2].appearancePatch.strokeW === 9, JSON.stringify(C2[0].appearancePatch));
  const its = F.buildSymbolItems(), it0 = its.find(x => x.index === 0), it1 = its.find(x => x.index === 1), it2 = its.find(x => x.index === 2);
  check('…the cell draws stroked, its neighbour does not', it0.cellAppearance && it0.cellAppearance.fillMode === 'stroke' && (!it1.cellAppearance || it1.cellAppearance.fillMode !== 'stroke') && it2.nestedAppearance.fillMode === 'stroke', JSON.stringify([it0.cellAppearance && it0.cellAppearance.fillMode, it2.nestedAppearance.fillMode]));
  F.state.symbolSelection = new Set([0, 1]); F.renderCellPropertiesPanel(); await w(50);
  check('a mixed selection reads Mixed', q('sel-cell-style').value === '__mixed', q('sel-cell-style').value);
  F.state.symbolSelection = new Set([0, 2]); F.renderCellPropertiesPanel(); await w(50);
  set('sel-cell-style', ''); await w(80);
  check('As drawn takes it off', !C2[0].appearancePatch && !C2[2].appearancePatch, JSON.stringify(C2[0].appearancePatch));
  check('Edit shape… is off with two cells selected', q('btn-cell-editshape').disabled, 'enabled');
  F.state.symbolSelection = new Set([1]); F.renderCellPropertiesPanel(); await w(50);
  q('btn-cell-editshape').click(); await w(80);
  check('…with one, it opens the cell in context', editing() && F.symbolEdit.index === 1, JSON.stringify(F.symbolEdit && F.symbolEdit.index));
  q('btn-symbol-edit-done').click(); await w(80);

  // ── the Element panel on the selection (Nov 30, 2026): every selected Element cell, only what was touched ──
  F.state.symbolCells = F.state.symbolCells.map(F.emptySymbolCell);
  [0, 1].forEach(i => F.patchCell(F.state.symbolCells[i], F.railPatch('element', nm)));
  const C3 = F.state.symbolCells; C3[0].seedParams.arcSweep = 160; C3[1].seedParams.arcSweep = 120;
  F.state.symbolSelection = new Set(); F.renderSymbol(); F.renderCellPropertiesPanel(); await w(80);
  const sweepEl = F.seedForSnapshot().arcSweep;
  F.state.symbolSelection = new Set([0, 1]); F.renderCellPropertiesPanel(); await w(80);
  check('a plain selection keeps the Symbol\\'s own panel (Diego, Dec 1, 2026: only a double press opens the Element panel)', !F.symbolBind && !document.querySelector('.tier-block[data-tier="element"]').classList.contains('active'), 'bound');
  await press(1, 1); await press(1, 2);   // a real double press on a selected cell
  check('…a double press on a selected cell keeps the selection and opens it', !!F.symbolBind && F.state.symbolSelection.size === 2 && !F.symbolEdit, [!!F.symbolBind, F.state.symbolSelection.size, !!F.symbolEdit].join(' / '));
  check('a double press on one of them brings the Element panel on all, on the first one', !!F.symbolBind && F.seedForSnapshot().arcSweep === 160 && document.querySelector('.tier-block[data-tier="element"]').classList.contains('active') && document.querySelector('.tier-block[data-tier="symbol"]').classList.contains('active'), String(F.seedForSnapshot().arcSweep));
  check('…no dim, no Done', !q('symbol-frame').classList.contains('is-cell-editing') && q('fb-symbol-edit-actions').hidden, 'mode on');
  set('rg-element-scale', 0.8); await w(80);
  check('an edit reaches every selected cell, and only what was touched', C3[0].ownAppearance.scale === C3[1].ownAppearance.scale && C3[0].seedParams.arcSweep === 160 && C3[1].seedParams.arcSweep === 120, JSON.stringify([C3[0].ownAppearance.scale, C3[1].ownAppearance.scale, C3[0].seedParams.arcSweep, C3[1].seedParams.arcSweep]));
  set('rg-arc-sweep', 210); await w(80);
  check('…Sweep on both', C3[0].seedParams.arcSweep === 210 && C3[1].seedParams.arcSweep === 210, [C3[0].seedParams.arcSweep, C3[1].seedParams.arcSweep].join(' / '));
  check('…the cells\\' Palette (colours, Gradient + Shadow) shows', q('panel').classList.contains('is-cell-colours') && q('fvs-palette').children.length > 0, 'hidden');
  check('…nothing went to the library', lib().length === n0 + 2, lib().length);
  F.state.symbolSelection = new Set([2]); F.renderCellPropertiesPanel(); await w(80);
  check('an empty cell selected: the panel is the Element step\\'s Element again', !F.symbolBind && F.seedForSnapshot().arcSweep === sweepEl && !q('panel').classList.contains('is-cell-colours'), String(F.seedForSnapshot().arcSweep));
  F.state.symbolSelection = new Set([0]); F.renderCellPropertiesPanel(); await w(80);
  F.setTier('element'); await w(300);
  check('another step: the panel lets go', !F.symbolBind && F.seedForSnapshot().arcSweep === sweepEl, String(F.seedForSnapshot().arcSweep));
  F.setTier('symbol'); await w(400);
  // a selected Component's panel ends with the step (Dec 1, 2026: it stayed open on the Element step)
  F.state.symbolCells = F.state.symbolCells.map(F.emptySymbolCell);
  F.patchCell(F.state.symbolCells[0], { ...F.railPatch('component', CN), span: false }); F.renderSymbol();
  F.patchCell(F.state.symbolCells[1], { ...F.railPatch('component', CN), span: false }); F.renderSymbol();
  F.state.symbolSelection = new Set([0, 1]); F.renderCellPropertiesPanel(); await w(80); await press(0, 1); await press(0, 2);
  const softOn = !!F.symbolEdit && F.symbolEdit.soft;
  F.setTier('element'); await w(400);
  check('a selected Component\\'s panel ends on another step', softOn && !F.symbolEdit && q('sce-cell-section').hidden && q('symbol-edit-state-section').hidden, [softOn, !!F.symbolEdit, q('sce-cell-section').hidden].join(' / '));
  F.setTier('symbol'); await w(400);
  // ── Apply to (Dec 1, 2026): This cell (default) · Selection · Every use ──
  const scope = v => q('seg-edit-scope').querySelector('[data-scope="' + v + '"]');
  const pressed = () => (q('seg-edit-scope').querySelector('[aria-pressed="true"]') || {}).dataset?.scope;
  F.state.symbolSelection = new Set(); F.renderCellPropertiesPanel();
  F.state.symbolCells = F.state.symbolCells.map(F.emptySymbolCell);
  const A = F.state.symbolCells;
  [0, 1, 2, 3].forEach(i => { F.patchCell(A[i], F.railPatch('element', nm)); A[i].seedParams.arcSweep = 100; });
  F.renderSymbol(); await w(150);
  await press(0, 1); await press(0, 2);
  check('Apply to shows on an Element used by other cells, This cell first; no Selection with one cell', !q('row-edit-scope').hidden && pressed() === 'cell' && scope('selection').hidden && !scope('uses').hidden, [q('row-edit-scope').hidden, pressed(), scope('selection').hidden].join(' / '));
  set('rg-arc-sweep', 222); await w(100);
  check('This cell: only the edited cell changes', A[0].seedParams.arcSweep === 222 && A[1].seedParams.arcSweep === 100, [A[0].seedParams.arcSweep, A[1].seedParams.arcSweep].join(' / '));
  scope('uses').click(); await w(100);
  check('Every use: every cell with that Element takes the edit at once', [0, 1, 2, 3].every(i => F.state.symbolCells[i].seedParams.arcSweep === 222), F.state.symbolCells.slice(0, 4).map(c => c.seedParams.arcSweep).join(','));
  scope('cell').click(); await w(100);
  check('…back to This cell: the others are as they were', F.state.symbolCells[1].seedParams.arcSweep === 100 && F.state.symbolCells[3].seedParams.arcSweep === 100 && F.state.symbolCells[0].seedParams.arcSweep === 222, F.state.symbolCells.slice(0, 4).map(c => c.seedParams.arcSweep).join(','));
  scope('uses').click(); await w(60);
  q('btn-symbol-edit-done').click(); await w(150);
  const B4 = F.state.symbolCells;
  check('Done on Every use: every cell keeps it, under the one saved name', B4.slice(0, 4).every(c => c.seedParams.arcSweep === 222 && c.elementName === B4[0].elementName) && q('row-edit-scope').hidden, B4.slice(0, 4).map(c => c.elementName).join(','));
  // a Component
  F.state.symbolCells = F.state.symbolCells.map(F.emptySymbolCell);
  [0, 1, 2].forEach(i => F.patchCell(F.state.symbolCells[i], { ...F.railPatch('component', CN), span: false }));
  F.renderSymbol(); await w(150);
  const savedCN = JSON.stringify(F.LIBRARY.read()[CN]);
  await press(0, 1); await press(0, 2);
  check('a Component used by other cells: Apply to, This cell first', !q('row-edit-scope').hidden && pressed() === 'cell', pressed());
  await pressInner(0); set('rg-element-scale', 55); await w(100);
  const K = F.state.symbolCells;
  check('This cell: the edited cell draws the working copy, the others the saved Component', K[0].componentName !== CN && K[1].componentName === CN && K[2].componentName === CN, K.slice(0, 3).map(c => c.componentName).join(' | '));
  scope('uses').click(); await w(100);
  check('Every use: all three draw it', K.slice(0, 3).every(c => c.componentName === K[0].componentName && c.componentName !== CN), K.slice(0, 3).map(c => c.componentName).join(' | '));
  scope('cell').click(); await w(60);
  q('btn-symbol-edit-done').click(); await w(150);
  const NC = F.state.symbolCells[0].componentName;
  check('Done on This cell: a new entry for that cell only; the others and the saved one unchanged', NC !== CN && !!F.LIBRARY.read()[NC] && F.state.symbolCells[1].componentName === CN && F.state.symbolCells[2].componentName === CN && JSON.stringify(F.LIBRARY.read()[CN]) === savedCN, [NC, F.state.symbolCells[1].componentName].join(' | '));
  // several Element cells, a double press on one of them
  F.state.symbolCells = F.state.symbolCells.map(F.emptySymbolCell);
  [0, 1, 2, 3].forEach(i => { F.patchCell(F.state.symbolCells[i], F.railPatch('element', nm)); F.state.symbolCells[i].seedParams.arcSweep = 100; });
  F.renderSymbol(); F.state.symbolSelection = new Set([0, 1]); F.renderCellPropertiesPanel(); await w(80);
  await press(1, 1); await press(1, 2);
  check('several selected: Apply to starts on Selection', !!F.symbolBind && pressed() === 'selection' && !scope('selection').hidden, pressed());
  set('rg-arc-sweep', 300); await w(100);
  const G = () => F.state.symbolCells.slice(0, 4).map(c => c.seedParams.arcSweep).join(',');
  check('Selection: the two selected change', G() === '300,300,100,100', G());
  scope('uses').click(); await w(100);
  check('Every use: all four', G() === '300,300,300,300', G());
  scope('cell').click(); await w(100);
  check('This cell: only the one double-pressed', G() === '100,300,100,100', G());
  F.state.symbolSelection = new Set(); F.renderCellPropertiesPanel(); await w(80);
  check('a new selection ends it, Apply to hides', !F.symbolBind && q('row-edit-scope').hidden, String(!!F.symbolBind));
  return rows;`);
const fails = rows.filter(x => x.startsWith('✗'));
for (const x of rows) console.log('  ' + x);
const errs = P.errors.filter(e => !/Failed to load resource/.test(e));
if (errs.length) console.log('  console: ' + errs.slice(0, 3).join(' | '));
const ok = !fails.length && !errs.length;
console.log(`\nFVS symbol in context: ${ok ? 'PASS' : 'FAIL'} — ${rows.length} checks${fails.length ? `, ${fails.length} failed` : ''}`);
await P.close(ok ? 0 : 1);
