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
  return rows;`);
const fails = rows.filter(x => x.startsWith('✗'));
for (const x of rows) console.log('  ' + x);
const errs = P.errors.filter(e => !/Failed to load resource/.test(e));
if (errs.length) console.log('  console: ' + errs.slice(0, 3).join(' | '));
const ok = !fails.length && !errs.length;
console.log(`\nFVS symbol in context: ${ok ? 'PASS' : 'FAIL'} — ${rows.length} checks${fails.length ? `, ${fails.length} failed` : ''}`);
await P.close(ok ? 0 : 1);
