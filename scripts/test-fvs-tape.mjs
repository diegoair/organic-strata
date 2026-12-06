#!/usr/bin/env node
// FVS Pattern · masking tape (Dec 5, 2026 — from explorations/masking-tape): the tape keys of engine/03-tape.js in
// patternGeometry — the Pattern of before untouched with every tape key at its default, the new types drawn, Contour
// following the shape.
// Usage: scripts/test-fvs-tape.sh
import { openChrome } from './lib/chrome-page.mjs';

const P = await openChrome({ timeoutMs: 3 * 60 * 1000 });
await P.goto('/fvs/', 'window.__fvs && window.__fvs.isReady');
const rows = await P.ev(`const F = window.__fvs, rows = [], check = (n, ok, got) => rows.push((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' — ' + got));
  const ext = { cx: 50, cy: 50, r: 50 * Math.SQRT2 }, G = (p, shape) => F.patternGeometry({ ...F.PATTERN_DEFAULTS, ...p }, ext, shape);
  check('every tape key has a default, and none is active by default', Object.keys(F.TAPE_DEFAULTS).every(k => k in F.PATTERN_DEFAULTS) && !F.tapeActive(F.PATTERN_DEFAULTS), 'active');
  // the Pattern of before: the same lines string with and without the tape keys at their defaults
  for (const t of ['lines', 'crosshatch', 'dots', 'concentric']) {
    const a = F.patternGeometry({ patType: t, patSpacing: 8, patWeight: 2, patAngle: 30 }, ext).d;
    const b = G({ patType: t, patSpacing: 8, patWeight: 2, patAngle: 30 }).d;
    check(t + ': unchanged with every tape key at its default', a === b && a.length > 0, a.length + ' vs ' + b.length);
  }
  const plain = G({ patType: 'lines' }).d, wave = G({ patType: 'lines', patAmp: 3, patPeriod: 20 }).d;
  check('Lines + Amplitude: a different, longer path (sampled)', wave !== plain && wave.length > plain.length, wave.length);
  check('Lines + Phase only: not the plain lines', G({ patType: 'lines', patPhase: 10, patAmp: 2 }).d !== wave, 'same');
  const irr1 = G({ patType: 'lines', patIrreg: 2, patSeed: 1 }).d, irr2 = G({ patType: 'lines', patIrreg: 2, patSeed: 2 }).d;
  check('Irregularity: seeded (same seed same path, another seed another)', irr1 === G({ patType: 'lines', patIrreg: 2, patSeed: 1 }).d && irr1 !== irr2, 'unseeded');
  const conc = G({ patType: 'concentric' }).d, moved = G({ patType: 'concentric', patOy: 100 }).d;
  check('Concentric: a moved origin draws other rings', moved !== conc && moved.length > 0, moved.length);
  const rays = G({ patType: 'rays', patSpacing: 10 }).d;
  check('Rays: one line per Spacing at half the box', (rays.match(/M/g) || []).length === Math.round(Math.PI * 2 * 25 / 10), (rays.match(/M/g) || []).length);
  const circle = 'M0 50A50 50 0 1 1 100 50A50 50 0 1 1 0 50Z';
  const cont = G({ patType: 'contour', patSpacing: 10 }, { d: circle, t: '' }).d;
  check('Contour: rings of the shape, one per Spacing inside it', (cont.match(/M/g) || []).length === 5, (cont.match(/M/g) || []).length);
  const half = G({ patType: 'contour', patSpacing: 10 }, { d: circle, t: 'scale(0.5)' }).d;
  check('Contour: follows the shape\\'s transform (a half-size circle has fewer rings)', (half.match(/M/g) || []).length < 5 && half.length > 0, (half.match(/M/g) || []).length);
  check('Contour without a shape: square rings', (G({ patType: 'contour', patSpacing: 10 }).d.match(/H/g) || []).length > 0, 'none');
  check('matrixOfTransform: translate · rotate · scale', (() => { const m = F.matrixOfTransform('translate(10,20) rotate(90) scale(2)'); return Math.abs(m.e - 10) < 1e-9 && Math.abs(m.f - 20) < 1e-9 && Math.abs(m.b - 2) < 1e-9; })(), 'wrong');
  // Own pattern (O-135): only the flag lets a layer's pattern keys win
  const A = { fillMode: 'fill', strokeW: 4, rounded: true, ...F.PATTERN_DEFAULTS, patType: 'lines' };
  check('layerLook: a layer without Own pattern takes the Element\\'s pattern (stray keys ignored)', F.layerLook({ look: { patType: 'rays' } }, A).patType === 'lines', F.layerLook({ look: { patType: 'rays' } }, A).patType);
  check('layerLook: Own pattern keeps the layer\\'s', F.layerLook({ look: { ownPattern: true, patType: 'rays', patAmp: 2 } }, A).patType === 'rays' && F.layerLook({ look: { ownPattern: true, patType: 'rays', patAmp: 2 } }, A).patAmp === 2, 'lost');
  // Cut out (O-134) on a Pattern layer: the shape black, the lines white in the mask
  const q = id => document.getElementById(id), w = ms => new Promise(r => setTimeout(r, ms));
  const set = (id, v) => { const e = q(id); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
  F.setTier('element'); await w(400); set('sel-seed-type', 'circle'); await w(300); set('sel-element-fillmode', 'fill'); await w(200);
  q('btn-layer-add').click(); await w(400);
  const L = F.state.layers, top = L.items[L.active]; top.role = 'pattern'; F.layersChanged(); F.showLayerStyle(top); await w(300);
  check('a Pattern layer shows Cut out and Own pattern', !q('element-patcut-row').hidden && !q('element-ownpat-row').hidden, 'hidden');
  const plainSvg = F.buildSeedPreviewSVG(F.getSeed(), 0, false, false, 200);
  q('chk-element-patcut').checked = true; q('chk-element-patcut').dispatchEvent(new Event('change')); await w(300);
  const cutSvg = F.buildSeedPreviewSVG(F.getSeed(), 0, false, false, 200);
  check('Cut out: the mask holds the shape in black and the lines in white', cutSvg.includes('fill="black"') && cutSvg.includes('stroke="white"') && !/stroke="white"/.test(plainSvg), 'no');
  q('chk-element-ownpat').checked = true; q('chk-element-ownpat').dispatchEvent(new Event('change')); await w(200);
  set('sel-element-pattern', 'rays'); await w(300);
  check('Own pattern: the layer draws Rays, the Element keeps its own type', top.look.ownPattern && top.look.patType === 'rays' && F.getElementAppearance().patType !== 'rays', JSON.stringify([top.look.patType, F.getElementAppearance().patType]));
  F.selectLayer(0); await w(300);
  check('another layer brings the Element\\'s pattern back into the block', q('sel-element-pattern').value !== 'rays' && !F.live.patStash, q('sel-element-pattern').value);
  const cv = document.createElement('canvas'); cv.width = cv.height = 200;
  const comp = F.state.components[0];
  if (comp) {
    const items = F.buildComponentItems(comp, F.getGrid());
    F.drawComponentCanvas(cv.getContext('2d'), items, F.getSeed(), { w: 200, h: 200 });
    const px = cv.getContext('2d').getImageData(0, 0, 200, 200).data; let n = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 0) n++;
    check('canvas twin: the Component draws (Cut out and Own pattern on canvas)', n > 1000, n);
  }
  // Paper gradient — its own layer (Dec 6, 2026, O-141 … O-146): the shared gradient's fill + the Paper's centre / radius
  const pal = F.state.colors;
  const legacy = F.paperLayers({ patType: 'gradient', gradType: 'linear', gradAngle: 0, stops: [0, 1] });
  check('Paper gradient: a Pattern-type gradient (before O-141) opens as the Gradient layer, no pattern', legacy.patType === 'none' && legacy.grad && legacy.grad.angle === 90, JSON.stringify(legacy));
  const gl = F.paperGradientSVG(legacy.grad, 200, 100);
  check('Paper gradient (legacy linear): drawn as before — Ink 1 → Ink 2 left to right across the Paper', gl.includes('<linearGradient') && gl.includes('x1="0.00"') && gl.includes('x2="200.00"') && gl.includes('stop-color="' + pal[0] + '"') && gl.includes('stop-color="' + pal[1 % pal.length] + '"'), gl.slice(0, 200));
  const gr = F.paperGradientSVG({ type: 'radial', radius: 50, cx: 25, cy: 75, stops: ['#111111', '#222222', 'transparent'], pos: [0, 0.3, 1] }, 200, 100);
  check('Paper gradient (radial): centre in % of the Paper, radius in % of its long side, stops where they sit', gr.includes('cx="50.00"') && gr.includes('cy="75.00"') && gr.includes('r="100.00"') && (gr.match(/<stop/g) || []).length === 3 && gr.includes('offset="0.30"'), gr.slice(0, 200));
  check('Paper gradient: a transparent stop lets the Paper colour through', /stop-opacity="0"/.test(gr), gr.slice(0, 300));
  const gUp = F.paperGradientSVG({ type: 'linear', angle: 180, stops: ['#ffffff', '#000000'] }, 100, 100);
  check('Paper gradient: the angle as the shared gradient (180 = top to bottom)', gUp.includes('y1="0.00"') && gUp.includes('y2="100.00"') && gUp.includes('x1="50.00"'), gUp.slice(0, 200));
  const prevOn = [F.live.paperGradOn, F.live.paperGrad, F.live.paperPatternOn];
  F.live.paperGradOn = true; F.live.paperGrad = F.clonePaperGrad({ stops: [F.state.paperColor === 'none' ? '#ffffff' : F.state.paperColor, '#000000'] }); F.live.paperPatternOn = false;
  const g1 = F.readGroundControls();
  F.live.paperPatternOn = true;
  const g2 = F.readGroundControls();
  [F.live.paperGradOn, F.live.paperGrad, F.live.paperPatternOn] = prevOn;
  check('Paper gradient: its own layer — on alone, no pattern; with a Pattern, both (O-141)', (F.state.paperColor === 'none' ? g1 === null : g1 && g1.patType === 'none' && g1.grad) && (F.state.paperColor === 'none' || (g2 && g2.patType !== 'none' && g2.grad)), JSON.stringify([g1, g2 && g2.patType]));
  const inks = Organica.plateExport && Organica.plateExport.inksOf ? Organica.plateExport.inksOf('<svg>' + gl + '</svg>') : null;
  check('Plates: the gradient\\'s stops are inks', !inks || (inks.map(String).join(' ').toLowerCase().includes(pal[0].toLowerCase())), JSON.stringify(inks));
  if (Organica.plateExport && Organica.plateExport.plateSVG) {
    const pg = F.paperGradientSVG({ type: 'linear', angle: 90, stops: ['#f3e9d2', '#000000'] }, 100, 100);
    const plate = Organica.plateExport.plateSVG('<svg viewBox="0 0 100 100" width="100" height="100"><rect width="100" height="100" fill="#f3e9d2"/>' + pg + '</svg>', ['#000000'], 0, '#f3e9d2');
    check('Plates: a stop in the Paper colour is the paper — clear on the plate', /stop-color="#000000" stop-opacity="0"/.test(plate) && !/#f3e9d2/i.test(plate), plate.slice(0, 400));
  }
  // Tape layer in the Symbol (Phase 3): a free layer that cuts what is below it, down to the Symbol's Paper
  F.setTier('element'); await w(400);
  set('sel-element-fillmode', 'fill'); await w(80);
  const nm = F.saveElementVariant(0, false, false, '0°', 'Tape test ' + Date.now().toString(36));
  F.setTier('symbol'); await w(700);
  set('sel-symcanvas-preset', 'Square 1:1'); set('sel-symgrid-gen', 'rectangular'); await w(400);
  set('symgen-cols', 2); set('symgen-rows', 2); await w(450);
  F.state.symbolCells = F.state.symbolCells.map(F.emptySymbolCell);
  let C = F.state.symbolCells;
  for (let i = 0; i < 4; i++) F.patchCell(C[i], F.railPatch('element', nm));
  F.renderSymbol(); await w(200);
  const noTape = F.buildSymbolSVG(), B0 = F.tapeTemplatePieces(F.tierSVGTagged()) || { pieces: [], widths: [] };
  check('no Tape layer: no tape mask, symbolHasTape false', !noTape.includes('id="tape-') && !F.symbolHasTape(), 'tape');
  const ti = F.addTapeLayer(); C = F.state.symbolCells; F.renderSymbol(); await w(200);
  const items = F.buildSymbolItems(), last = items[items.length - 1];
  check('Add tape: a free Tape layer on top, over the whole sheet', ti >= 4 && C[ti].source === 'tape' && C[ti].free.w === 1 && last.type === 'tape' && last.index === ti && F.symbolHasTape(), JSON.stringify([ti, last && last.type]));
  F.state.symbolSelection = new Set([ti]); F.selectionTouched(ti); F.renderSymbolCanvasOnly(); await w(150);   // a click on it (11-symbol-ui)
  check('A selected Tape: its controls open at once — the Selection with its Tape group, the bar named Tape (Dec 6, 2026)', !document.getElementById('sym-selection-section').hidden && !document.getElementById('sel-free-tape').hidden && document.getElementById('fvs-selbar').getAttribute('aria-label') === 'Selection: Tape', [document.getElementById('sym-selection-section').hidden, document.getElementById('fvs-selbar').getAttribute('aria-label')].join(' '));
  F.state.symbolSelection.clear(); F.selectionTouched(null); F.renderSymbolCanvasOnly();
  const tsvg = F.buildSymbolSVG(), mi = tsvg.indexOf('<mask id="tape-' + ti + '-'), gi = tsvg.indexOf('mask="url(#tape-' + ti + '-');
  check('the cells below it are inside the tape mask; the lines black in it', mi > 0 && gi > mi && tsvg.slice(gi).includes('data-cell-index="0"') && /<mask id="tape-[^>]*>[^]*stroke="black"/.test(tsvg), mi + '/' + gi);
  check('…and the Symbol\\'s Paper is outside the mask (it shows through the lines)', tsvg.indexOf('fill="' + F.state.paperColor + '"') < mi, 'inside');
  check('…the Tape layer has a click area of its own', new RegExp('data-cell-index="' + ti + '"><rect [^>]*fill="transparent"').test(tsvg), 'no hit');
  check('the tape\\'s width keeps one scale on a wide box (no stretch)', (() => { const T = F.tapeFrame({ cx: 0, cy: 0, w: 400, h: 100, rotation: 0, scaleX: 1, scaleY: 1 }); return Math.abs(T.W - 400) < 1e-6 && Math.abs(T.H - 100) < 1e-6 && /scale\\(1\\.00000,1\\.00000\\)/.test(T.tf); })(), 'stretched');
  C[0].z = C[ti].z + 1; F.renderSymbol(); await w(100);
  const above = F.buildSymbolSVG(), am = above.indexOf('mask="url(#tape-' + ti + '-'), close = above.indexOf('data-cell-index="' + ti + '"');
  check('a cell brought in front of the tape is drawn after it, uncut', above.lastIndexOf('data-cell-index="0"') > close && close > am, [am, close, above.lastIndexOf('data-cell-index="0"')].join(','));
  delete C[0].z; C[ti].tape = { ...C[ti].tape, patCut: true }; F.renderSymbol(); await w(100);
  const cut = F.buildSymbolSVG();
  check('Cut out: the box black, the lines white in the mask', /<mask id="tape-[^>]*>[^]*<path d="M[^"]*Z" fill="black"\\/>[^]*stroke="white"/.test(cut), 'no');
  const gm = cut.indexOf('<g mask="url(#tape-' + ti), head = cut.slice(gm, gm + 160);
  check('the first Tape lays a copy of the Paper under what it cuts (Multiply keeps its backdrop)', gm > 0 && /^<g mask="url[^>]*><rect width="[^"]*" height="[^"]*" fill="/.test(head) && head.includes('fill="' + F.state.paperColor + '"'), head.slice(0, 120));
  let threw = '';
  try { const cv2 = document.createElement('canvas'); cv2.width = cv2.height = 100; F.drawSymbolCanvas(cv2.getContext('2d')); } catch (e) { threw = e.message; }
  check('the canvas draw skips a Tape layer without failing (its PNG comes from the SVG)', !threw, threw);
  check('Back to the grid leaves a Tape layer free', F.attachFree([ti]).placed.length === 0 && F.state.symbolCells[ti].source === 'tape', 'moved');
  {   // a Tape laid on an empty grid does not block Fill the grid (Dec 6, 2026); the fill keeps it (keepFree)
    const keep = F.state.symbolCells;
    F.state.symbolCells = F.state.symbolCells.map(c => (c.source === 'tape' ? c : F.emptySymbolCell()));
    const why = F.symbolGenerateBlock();
    F.state.symbolCells = keep;
    check('Fill the grid: a Tape layer on an empty grid does not block it', why === '' || /save an Element/.test(why), why);
  }
  // Tape template (Phase 4): the lines tagged only for it, read back into pieces inside the sheet
  check('Tape template: no tag in a normal drawing', !F.buildSymbolSVG().includes('data-tape') && !F.live.tagTape, 'tagged');
  check('Tape template: nothing to cut in a drawing without tags', F.tapeTemplatePieces(noTape) === null, 'pieces');
  const tagged = F.tierSVGTagged(), Tc = F.tapeTemplatePieces(tagged);
  check('Cut out: one piece, the box with the lines cut out', tagged.includes('data-tape="cut"') && Tc && Tc.pieces.length === B0.pieces.length + 1 && Tc.pieces[Tc.pieces.length - 1].role === 'cut', Tc && [Tc.pieces.length, B0.pieces.length].join('/'));
  C[ti].tape = { ...C[ti].tape, patCut: false }; F.renderSymbol(); await w(100);
  const Tm = F.tapeTemplatePieces(F.tierSVGTagged()), SP = F.splitPaperScope();
  const inSheet = Tm && Tm.pieces.every(pc => { const b = SP.PathItem.create(pc.d); b.remove(); const r = b.bounds; return r.left >= Tm.x0 - 0.01 && r.top >= Tm.y0 - 0.01 && r.right <= Tm.x0 + Tm.w + 0.01 && r.bottom <= Tm.y0 + Tm.h + 0.01 && Math.abs(b.area) > 0; });
  check('Tape strips: one piece per strip, every piece inside the sheet', Tm && Tm.pieces.filter(pc => pc.role === 'mask').length - B0.pieces.filter(pc => pc.role === 'mask').length > 1 && inSheet, Tm && Tm.pieces.length);
  check('Tape strips: the strip width read back in the sheet units', Tm && Tm.widths.length === B0.widths.length + 1 && Tm.widths.every(v => v > 0), Tm && JSON.stringify([Tm.widths, Tm.spacings]));
  check('Tape template: no tag left in the next normal drawing (no cache keeps it)', !F.tierSVG().includes('data-tape'), 'leaked');
  const doc = F.tapeTemplateSVG();
  check('the template file: mm size, a group of strips, a legend and a 10 cm bar', doc && /^<svg[^>]* width="[0-9.]+mm"/.test(doc.svg) && doc.svg.includes('id="tape-mask"') && doc.svg.includes('>10 cm<') && doc.n === Tm.pieces.length, doc && doc.svg.slice(0, 120));
  // Ink mode (Dec 6, 2026 — O-147…O-149): the Tape as a filler, its lines in a Palette ink, no mask
  check('Mode: an old patCut reads Cut out; no mode reads Cut', F.tapeMode({ patCut: true }) === 'cutout' && F.tapeMode({}) === 'cut' && F.tapeMode({ mode: 'ink', patCut: true }) === 'ink', [F.tapeMode({ patCut: true }), F.tapeMode({})].join(' '));
  const tinks = F.state.colors;
  C[ti].tape = { ...C[ti].tape, mode: 'ink', patCut: false }; delete C[ti].tape.ink; F.renderSymbol(); await w(100);
  const ink = F.buildSymbolSVG();
  check('Ink: no tape mask; the lines stroke the last ink by default', !/<mask id="tape-/.test(ink) && ink.includes('stroke="' + tinks[tinks.length - 1] + '"') && F.tapeInk(C[ti].tape) === tinks[tinks.length - 1], F.tapeInk(C[ti].tape));
  check('Ink: the lines are drawn over the cells under it', ink.indexOf('clip-path="url(#tape-' + ti) > ink.indexOf('data-cell-index="0"'), 'under');
  C[ti].tape = { ...C[ti].tape, ink: 0 }; F.renderSymbol(); await w(100);
  check('Ink: follows the picked ink by index (Ink 1)', F.buildSymbolSVG().includes('stroke="' + tinks[0] + '"') && F.tapeInk(C[ti].tape) === tinks[0], F.tapeInk(C[ti].tape));
  const Ti = F.tapeTemplatePieces(F.tierSVGTagged());
  check('Ink: the template reads its lines as lines to paint (fill)', Ti && Ti.pieces.filter(pc => pc.role === 'fill').length > B0.pieces.filter(pc => pc.role === 'fill').length && Ti.pieces.filter(pc => pc.role === 'mask').length === B0.pieces.filter(pc => pc.role === 'mask').length, Ti && Ti.pieces.length);
  F.state.symbolSelection = new Set([ti]); F.selectionTouched(ti); F.renderSymbolCanvasOnly(); await w(150);   // a click on it
  const segOn = document.querySelector('#seg-sel-tape-mode [aria-pressed="true"]');
  check('the Selection shows the Mode as Ink, and the Ink row on Ink 1', segOn && segOn.dataset.mode === 'ink' && !document.getElementById('sel-tape-ink-row').hidden && document.getElementById('sel-sel-tape-ink').value === '0', segOn && segOn.dataset.mode);
  { const bar = document.getElementById('fvs-selbar'), on = () => (bar.querySelector('[data-act="mode"][aria-pressed="true"]') || {}).dataset;
    check('the bar: Tape mode Cut · Cut out · Ink, Ink pressed; Bring forward / Send backward; no Rule', on() && on().mode === 'ink' && bar.querySelectorAll('[data-act="mode"]').length === 3 && bar.querySelector('[data-act="forward"]') && bar.querySelector('[data-act="backward"]') && !bar.querySelector('[data-act="rule"]'), JSON.stringify([on() && on().mode, [...bar.querySelectorAll('[data-act]')].map(b => b.dataset.act + ':' + b.getAttribute('aria-pressed') + ':' + b.getAttribute('aria-disabled')), C[ti].tape.mode, C[ti].locked]));
    bar.querySelector('[data-act="mode"][data-mode="cut"]').click(); await w(100);
    check('…a press on Cut in the bar sets the Tape (through the panel control) and the bar follows', C[ti].tape.mode === 'cut' && on() && on().mode === 'cut' && document.querySelector('#seg-sel-tape-mode [aria-pressed="true"]').dataset.mode === 'cut', C[ti].tape.mode);
    bar.querySelector('[data-act="mode"][data-mode="ink"]').click(); await w(100); }
  document.querySelector('#seg-sel-tape-mode [data-mode="cutout"]').click(); await w(100);
  check('a click on Cut out sets the mode (and patCut, for older readers) and hides the Ink row', C[ti].tape.mode === 'cutout' && C[ti].tape.patCut === true && document.getElementById('sel-tape-ink-row').hidden, JSON.stringify([C[ti].tape.mode, C[ti].tape.patCut]));
  { const g = id => document.getElementById(id);   // More, cleaned (O-159…O-166): only what a Tape can use
    check('a Tape: no Save selection, no Save as asset, no Clear; Delete free layer in its place', g('btn-sel-save').hidden && g('btn-sel-asset').hidden && g('btn-sel-clear').hidden && !g('btn-sel-delete-free').hidden && g('btn-sel-delete-free').getAttribute('aria-label') === 'Delete free layer' && g('btn-sel-lock').getAttribute('aria-label') === 'Lock free layer', JSON.stringify(['btn-sel-save', 'btn-sel-asset', 'btn-sel-clear', 'btn-sel-delete-free'].map(id => g(id).hidden)));
    check('a Tape: no Back to the grid (panel and bar), no Flip', g('btn-sel-attach').hidden && !document.querySelector('#fvs-selbar [data-act="attach"]:not([hidden])') && g('row-cellprop-flip').hidden, JSON.stringify([g('btn-sel-attach').hidden, g('row-cellprop-flip').hidden]));
    F.state.symbolSelection = new Set([ti, 0]); F.selectionTouched(0); F.renderSymbol(); await w(300);
    if (g('sym-selection-section').hidden) { document.querySelector('#fvs-selbar [data-act="more"]').click(); await w(120); }   // a grid cell in it: the section opens on More
    check('a Tape with a grid cell: Clear counts the grid cells only (Clear 1 cell), no Delete free layer', !g('btn-sel-clear').hidden && g('btn-sel-clear').getAttribute('aria-label') === 'Clear 1 cell' && g('btn-sel-delete-free').hidden, JSON.stringify([g('btn-sel-clear').getAttribute('aria-label'), [...F.state.symbolSelection], C[0] && { s: C[0].source, f: !!C[0].free, l: C[0].locked }, C.length]));
    const keep = C[0].source; g('btn-sel-clear').click(); await w(120);
    check('…Clear empties the grid cell and leaves the Tape', C[0].source === 'empty' && C[ti] && C[ti].source === 'tape', JSON.stringify([keep, C[0].source, C[ti] && C[ti].source]));
    F.state.symbolSelection = new Set([ti]); F.selectionTouched(ti); F.renderSymbol(); await w(300); }
  C[ti].tape = { ...C[ti].tape, mode: 'cut', patCut: false }; delete C[ti].tape.ink;
  F.state.symbolSelection.clear(); F.selectionTouched(null); F.renderSymbol(); await w(700);
  { const g = id => document.getElementById(id), tapes = () => F.state.symbolCells.filter(c => c.source === 'tape').length, n0 = tapes();
    F.state.symbolSelection = new Set([ti]); F.selectionTouched(ti); F.renderSymbol(); await w(300);
    g('btn-sel-delete-free').click(); await w(60);
    check('Delete free layer is armed: one click deletes nothing', tapes() === n0, tapes());
    g('btn-sel-delete-free').click(); await w(900);
    check('…the second deletes the Tape, and the selection ends', tapes() === n0 - 1 && F.state.symbolSelection.size === 0, JSON.stringify([n0, tapes()]));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', metaKey: true, bubbles: true })); await w(300);
    check('⌘Z: the Tape is back', tapes() === n0, tapes()); }
  return rows;`);
const fails = rows.filter(x => x.startsWith('✗'));
for (const x of rows) console.log('  ' + x);
const errs = P.errors.filter(e => !/Failed to load resource/.test(e));
if (errs.length) console.log('  console: ' + errs.slice(0, 3).join(' | '));
const ok = !fails.length && !errs.length;
console.log(`\nFVS tape: ${ok ? 'PASS' : 'FAIL'} — ${rows.length} checks${fails.length ? `, ${fails.length} failed` : ''}`);
await P.close(ok ? 0 : 1);
