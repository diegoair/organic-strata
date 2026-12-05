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
  return rows;`);
const fails = rows.filter(x => x.startsWith('✗'));
for (const x of rows) console.log('  ' + x);
const errs = P.errors.filter(e => !/Failed to load resource/.test(e));
if (errs.length) console.log('  console: ' + errs.slice(0, 3).join(' | '));
const ok = !fails.length && !errs.length;
console.log(`\nFVS tape: ${ok ? 'PASS' : 'FAIL'} — ${rows.length} checks${fails.length ? `, ${fails.length} failed` : ''}`);
await P.close(ok ? 0 : 1);
