#!/usr/bin/env node
// FVS Symbol › Palette › Keep own colours (Dec 1, 2026 — plan "the Symbol's Palette recolours every content, by slot"):
// switched off, every saved Element and Component in the cells takes the Symbol's palette by slot (its ink n = the
// Symbol's ink n, wrapping) and the Symbol's Paper; a cell's own colour still wins, a Recolour's colourway is kept;
// switched on (and on every Symbol saved before) the drawing is byte-identical to before. Stored as colorRule.contents.
// Usage: node --experimental-websocket --no-warnings scripts/test-fvs-symbol-palette-slot.mjs — exits 1 on a failure.
import { openChrome } from './lib/chrome-page.mjs';

const P = await openChrome({ timeoutMs: 4 * 60 * 1000 });
await P.goto('/fvs/', 'window.__fvs && window.__fvs.isReady');
const rows = await P.ev(`const F = window.__fvs, q = id => document.getElementById(id), w = ms => new Promise(r => setTimeout(r, ms));
  const set = (id, v) => { const e = q(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
  const rows = [], check = (n, ok, got) => rows.push((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' — ' + got));
  const lc = a => (a || []).map(x => String(x).toLowerCase());
  const svg = () => F.buildSymbolSVG().replace(/<metadata>[^<]*<.metadata>/, '');   // the export time aside
  const E3 = ['#e01010', '#10a010', '#1010e0'];
  // a saved Element and a saved Component, both drawn with three inks of their own
  F.setTier('element'); await w(400);
  set('sel-element-fillmode', 'fill'); await w(80);
  F.state.colors = E3.slice(); F.buildPalette(); F.renderSeedPreview && F.renderSeedPreview(); await w(100);
  const EN = F.saveElementVariant(0, false, false, '0°', 'Slot el ' + Date.now().toString(36));
  F.setTier('component'); await w(500);
  set('rg-grid-cols', 2); set('rg-grid-rows', 2); await w(200); q('btn-generate').click(); await w(1000);
  F.quickSaveComponentToLibrary(F.state.components[0].id); await w(200);
  const CN = F.getSelectedComponent().savedName;
  const entry = F.loadComponentLibrary ? F.loadComponentLibrary()[CN] : null;
  F.setTier('symbol'); await w(700);
  set('sel-symcanvas-preset', 'Square 1:1'); set('sel-symgrid-gen', 'rectangular'); await w(400);
  set('symgen-cols', 3); set('symgen-rows', 1); await w(450);
  F.state.symbolCells = F.state.symbolCells.map(F.emptySymbolCell);
  F.patchCell(F.state.symbolCells[0], F.railPatch('element', EN));
  F.patchCell(F.state.symbolCells[1], { ...F.railPatch('component', CN), span: false });
  F.patchCell(F.state.symbolCells[2], F.railPatch('element', EN));
  F.state.symbolClipEnabled = false; F.state.symbolOverlap.amount = 0;
  // the Symbol's own palette: two inks, unlike the contents' three
  const S = ['#111111', '#777777'];
  F.state.colors = S.slice(); F.buildPalette(); F.syncColorRuleUI(); F.renderSymbol(); await w(200);
  const items = () => F.buildSymbolItems();
  const sw = q('chk-contents-own');
  check('the switch shows on the Symbol step, off on a new Symbol (Diego, Dec 2, 2026: its contents in its Palette)', !q('row-contents-own').hidden && !sw.checked && F.state.colorRule.contents === 'slot', q('row-contents-own').hidden + ' / ' + sw.checked);
  sw.checked = true; sw.dispatchEvent(new Event('change', { bubbles: true })); await w(200);   // on: the contents' own colours, as before
  const svgOwn = svg();
  const el0 = items().find(it => it.index === 0), co0 = items().find(it => it.index === 1);
  check('on: the Element cell keeps its own inks', JSON.stringify(lc(el0.inks)) === JSON.stringify(lc(F.state.symbolCells[0].ownColors)), JSON.stringify(el0.inks));
  check('on: the Component keeps its own inks', co0 && JSON.stringify(lc(co0.nestedColors)) !== JSON.stringify(lc(S)) && !lc(co0.nestedColors).every(c => S.includes(c)), JSON.stringify(co0 && co0.nestedColors));
  // off: by slot
  sw.checked = false; sw.dispatchEvent(new Event('change', { bubbles: true })); await w(200);
  check('off: stored as colorRule.contents = slot', F.state.colorRule.contents === 'slot', JSON.stringify(F.state.colorRule));
  const el1 = items().find(it => it.index === 0), co1 = items().find(it => it.index === 1);
  const own = F.state.symbolCells[0].ownColors, want = own.map((_, i) => S[i % S.length]);
  check('off: the Element\\'s ink n = the Symbol\\'s ink n (wrapping past the strip)', JSON.stringify(lc(el1.inks)) === JSON.stringify(want) && lc([el1.color])[0] === S[0], JSON.stringify(el1.inks) + ' color ' + el1.color);
  const cw = co1 && co1.nestedColors;
  check('off: the Component\\'s inks by slot too, with the Symbol\\'s Paper', cw && lc(cw).every((c, i) => c === S[i % S.length]) && String(co1.nestedPaper).toLowerCase() === String(F.state.paperColor).toLowerCase(), JSON.stringify(cw) + ' paper ' + (co1 && co1.nestedPaper));
  { const all = F.LIBRARY.read(), was = all[CN].paperColor; all[CN].paperColor = 'none'; F.LIBRARY.write(all);   // a transparent Paper stays transparent (Diego, Dec 2, 2026)
    const p = items().find(it => it.index === 1).nestedPaper; const back = F.LIBRARY.read(); back[CN].paperColor = was; F.LIBRARY.write(back);
    check('off: a Component with a transparent Paper keeps it transparent', p === 'none', String(p)); }
  check('off: the drawing changed', svg() !== svgOwn, 'same SVG');
  check('off: no Element Paper of its own under it (the Symbol\\'s)', !el1.ownPaper, String(el1.ownPaper));
  // a cell's own colour still wins; a Recolour colourway is kept
  F.state.symbolCells[2].color = '#abcdef'; F.renderSymbol(); await w(80);
  check('a cell\\'s own colour still wins for its ink 1', String(items().find(it => it.index === 2).color).toLowerCase() === '#abcdef', items().find(it => it.index === 2).color);
  F.state.symbolCells[2].color = null;
  F.state.symbolCells[1].colourway = { colors: ['#ff00ff', '#00ffff', '#ffff00'], paper: '#ffffff' }; F.renderSymbol(); await w(80);
  check('a Recolour colourway is kept', lc(items().find(it => it.index === 1).nestedColors)[0] === '#ff00ff', JSON.stringify(items().find(it => it.index === 1).nestedColors));
  delete F.state.symbolCells[1].colourway; F.renderSymbol(); await w(80);
  // the library entry and the thumbnail carry it
  const ent = F.buildSymbolLibraryEntry();
  check('the library entry carries it (colorRule.contents)', ent.colorRule && ent.colorRule.contents === 'slot', JSON.stringify(ent.colorRule));
  const thumb = F.symbolEntryThumbSVG(ent);
  check('…and its thumbnail draws by slot (the Symbol\\'s ink 1, not the contents\\')', thumb.toLowerCase().includes(S[0]) && !thumb.toLowerCase().includes(E3[0]), 'thumbnail inks');
  // the Figure's level of this Symbol keeps it, so the Figure draws what the Symbol draws
  await F.loadFigureTier(); const lv = F.symbolLevelFromLiveState();
  check('the Figure\\'s Symbol level keeps it', lv && lv.colorRule && lv.colorRule.contents === 'slot', JSON.stringify(lv && lv.colorRule));
  // on again: byte-identical
  sw.checked = true; sw.dispatchEvent(new Event('change', { bubbles: true })); await w(200);
  check('on again: the colour rule has no contents, the SVG is as before', F.state.colorRule.contents === undefined && svg() === svgOwn, JSON.stringify(F.state.colorRule));
  // a saved Symbol from before (no contents) opens with the switch on
  const old = { ...ent, colorRule: { mode: ent.colorRule.mode, offset: ent.colorRule.offset } };
  F.applySymbolLibraryEntryToUI(old); await w(300);
  check('a Symbol saved before opens with Keep own colours on', sw.checked && F.state.colorRule.contents === undefined, sw.checked + ' ' + JSON.stringify(F.state.colorRule));
  // elsewhere the switch hides
  F.setTier('element'); await w(400);
  check('the switch hides on the Element step', q('row-contents-own').hidden, 'shown');
  return rows;`);
const errs = P.errors.filter(e => !/supabase|Failed to fetch|net::/i.test(String(e)));
if (errs.length) rows.push('✗ page errors — ' + errs.slice(0, 3).join(' | '));
console.log(rows.join('\n'));
const bad = rows.filter(r => r.startsWith('✗')).length;
console.log(bad ? `FVS symbol palette slot: FAIL — ${bad} of ${rows.length}` : `FVS symbol palette slot: PASS — ${rows.length} checks`);
await P.close(bad ? 1 : 0);   // close() exits the process: the code goes with it
