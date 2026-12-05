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
  // Paper gradient (Phase 2, O-136): stops from the Palette inks, hex stop-colors so Plates map them
  const gl = F.paperGradientSVG({ patType: 'gradient', gradType: 'linear', gradAngle: 0, stops: [0, 1] }, 200, 100);
  const pal = F.state.colors;
  check('Paper gradient (linear): a userSpace linearGradient from Ink 1 to Ink 2 across the Paper', gl.includes('<linearGradient') && gl.includes('x1="0.00"') && gl.includes('x2="200.00"') && gl.includes('stop-color="' + pal[0] + '"') && gl.includes('stop-color="' + pal[1 % pal.length] + '"'), gl.slice(0, 160));
  const gr = F.paperGradientSVG({ patType: 'gradient', gradType: 'radial', gradRadius: 50, patOx: 25, patOy: 75, stops: [0, 1, 0] }, 200, 100);
  check('Paper gradient (radial): centre in % of the Paper, radius in % of its long side, 3 stops', gr.includes('cx="50.00"') && gr.includes('cy="75.00"') && gr.includes('r="100.00"') && (gr.match(/<stop/g) || []).length === 3, gr.slice(0, 160));
  const inks = Organica.plateExport && Organica.plateExport.inksOf ? Organica.plateExport.inksOf('<svg>' + gl + '</svg>') : null;
  check('Plates: the gradient\\'s stops are inks', !inks || (inks.map(String).join(' ').toLowerCase().includes(pal[0].toLowerCase())), JSON.stringify(inks));
  return rows;`);
const fails = rows.filter(x => x.startsWith('✗'));
for (const x of rows) console.log('  ' + x);
const errs = P.errors.filter(e => !/Failed to load resource/.test(e));
if (errs.length) console.log('  console: ' + errs.slice(0, 3).join(' | '));
const ok = !fails.length && !errs.length;
console.log(`\nFVS tape: ${ok ? 'PASS' : 'FAIL'} — ${rows.length} checks${fails.length ? `, ${fails.length} failed` : ''}`);
await P.close(ok ? 0 : 1);
