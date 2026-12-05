// Flexible Visual System · engine/03-tape — the masking-tape lines of a Pattern (Dec 5, 2026 — Diego, from
// explorations/masking-tape: "la feature tape con tutti i parametri"). Pure maths, no state, no DOM.
// The Pattern's Lines / Concentric gain a wave (Amplitude, Period), a Phase (the wave moving on line by line) and an
// Irregularity (a hand-laid tremor, seeded); Concentric gains an origin; Rays are new (lines from the origin). Everything is in
// the Element's own 0..100 box, like patternGeometry (engine/05-render-component.js), which calls these only when a tape
// key is set — with every tape key at its default the Pattern draws exactly what it drew before.
// Contour (the shape inset again and again) needs the shape and paper.js: it lives in engine/05 (contourGeometry).
// Map: docs/FVS.md §5 (Pattern).

const TAU = Math.PI * 2;
const f = v => v.toFixed(2);

// The tape keys (beside patType / patSpacing / patWeight / patAngle). Defaults = no tape.
export const TAPE_DEFAULTS = { patAmp: 0, patPeriod: 30, patPhase: 0, patIrreg: 0, patOx: 50, patOy: 50, patSeed: 0, patCut: false };
// Does this pattern use any tape key? (No → the Pattern's original geometry, byte for byte.)
export const tapeActive = p => !!(+p.patAmp || +p.patPhase || +p.patIrreg || (p.patType === 'concentric' && (+p.patOx !== 50 || +p.patOy !== 50)) || p.patType === 'rays');

// Seeded 1-D value noise in [-1, 1] (the wobble).
const _noise = new Map();
function noiseOf(seed) {
  const key = seed | 0;
  if (_noise.has(key)) return _noise.get(key);
  let a = (key * 9973 + 7) | 0;
  const rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const T = new Float32Array(512);
  for (let i = 0; i < 512; i++) T[i] = rnd() * 2 - 1;
  const fn = x => { const i = Math.floor(x), t = x - i, u = t * t * (3 - 2 * t), p = T[i & 511], q = T[(i + 1) & 511]; return p + (q - p) * u; };
  _noise.set(key, fn);
  return fn;
}
const poly = pts => { let d = `M${f(pts[0][0])} ${f(pts[0][1])}`; for (let i = 1; i < pts.length; i++) d += `L${f(pts[i][0])} ${f(pts[i][1])}`; return d; };

// The origin of Concentric / Rays: the shape's own centre (ext) moved by Origin − 50, so the default is the centre and
// the origin follows the shape when it moves.
export const tapeOrigin = (p, ext) => [ext.cx + (+p.patOx - 50), ext.cy + (+p.patOy - 50)];

// Lines with a wave / drift / wobble: the same lattice as the plain Lines (offsets k·s from the box centre, anchored so
// stacked layers line up), each line sampled along its length and displaced across it.
export function tapeLines(p, ext, s, deg) {
  const A = +p.patAmp || 0, lam = Math.max(2, +p.patPeriod || 30), dr = (+p.patPhase || 0) / 100 * TAU, wb = +p.patIrreg || 0;
  const nz = noiseOf(p.patSeed), step = Math.max(0.5, Math.min(2, lam / 12));
  const r = ext.r + s + A + wb, cx = ext.cx, cy = ext.cy;
  const a = deg * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
  const dx = cx - 50, dy = cy - 50, cn = dx * nx + dy * ny, cu = dx * ux + dy * uy;
  let d = '';
  for (let k = Math.floor((cn - r) / s); k <= Math.ceil((cn + r) / s); k++) {
    const o = k * s, bx = 50 + nx * o, by = 50 + ny * o, pts = [];
    for (let u = cu - r; u <= cu + r + step * 0.5; u += step) {
      const off = A * Math.sin(TAU * u / lam + k * dr) + wb * nz(u * 0.06 + k * 7.31);
      pts.push([bx + ux * u + nx * off, by + uy * u + ny * off]);
    }
    if (pts.length > 1) d += poly(pts);
  }
  return d;
}
// Concentric rings around the origin, with a wave along each ring (a whole number of waves, so it closes) and a wobble.
export function tapeArcs(p, ext, s) {
  const A = +p.patAmp || 0, lam = Math.max(2, +p.patPeriod || 30), dr = (+p.patPhase || 0) / 100 * TAU, wb = +p.patIrreg || 0;
  const nz = noiseOf(p.patSeed), step = Math.max(0.5, Math.min(2, lam / 12)), a0 = (+p.patAngle || 0) * Math.PI / 180;
  const [ox, oy] = tapeOrigin(p, ext), far = Math.hypot(ox - ext.cx, oy - ext.cy) + ext.r + s + A + wb;
  let d = '';
  for (let k = 1; k * s <= far; k++) {
    const R = k * s, n = Math.max(24, Math.ceil(TAU * R / step)), cyc = Math.max(1, Math.round(TAU * R / lam)), pts = [];
    for (let i = 0; i <= n; i++) {
      const th = TAU * (i % n) / n;
      const rr = R + A * Math.sin(cyc * th + k * dr) + wb * 0.7 * (nz(k * 7.31 + 2 * Math.cos(th)) + nz(k * 3.1 + 40 + 2 * Math.sin(th)));
      pts.push([ox + rr * Math.cos(th + a0), oy + rr * Math.sin(th + a0)]);
    }
    d += poly(pts) + 'Z';
  }
  return d;
}
// Rays from the origin, one every Spacing at half the box (so Spacing reads alike on Lines and Rays), turned by Angle.
export function tapeRays(p, ext, s) {
  const A = +p.patAmp || 0, lam = Math.max(2, +p.patPeriod || 30), dr = (+p.patPhase || 0) / 100 * TAU, wb = +p.patIrreg || 0;
  const nz = noiseOf(p.patSeed), step = Math.max(0.5, Math.min(2, lam / 12)), a0 = (+p.patAngle || 0) * Math.PI / 180;
  const [ox, oy] = tapeOrigin(p, ext), far = Math.hypot(ox - ext.cx, oy - ext.cy) + ext.r + A + wb;
  const n = Math.max(3, Math.round(TAU * 25 / s));
  let d = '';
  for (let k = 0; k < n; k++) {
    const th = TAU * k / n + a0, c = Math.cos(th), sn = Math.sin(th), pts = [];
    for (let t = 0; t <= far + step * 0.5; t += step) {
      const off = A * Math.sin(TAU * t / lam + k * dr) * Math.min(1, t / (lam * 0.5)) + wb * nz(t * 0.06 + k * 7.31);
      pts.push([ox + t * c - off * sn, oy + t * sn + off * c]);
    }
    d += poly(pts);
  }
  return d;
}
