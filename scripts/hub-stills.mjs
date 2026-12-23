#!/usr/bin/env node
// The hub's stills (hub/stills/<name>.webp, Dec 23, 2026): one picture per card. A tool's is made BY the tool; an
// exploration's or a reference page's is a photograph of that page; a written document has no picture of its own, so it
// gets a plate drawn here from real data where there is some (doc-<name>); a manual uses its tool's still.
// Each recipe opens the real page in a headless Chrome with a throwaway profile, sets it up, and photographs its
// stage at 3:2. The photo tools share one source picture (a still life ray-marched here, so there is no licence to
// clear); the animators open real exports from gallery/samples/.
// Usage: node --experimental-websocket scripts/hub-stills.mjs [--out dir] [name …]     (no name = all, 4 at a time)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { openChrome, ROOT } from './lib/chrome-page.mjs';

const W = 640, MAX_KB = 80;   // a card is ~265 px wide at 1440: two pixels per point (scripts/check.py holds the limit)
const args = process.argv.slice(2), oi = args.indexOf('--out');
const OUT = oi >= 0 ? path.resolve(args.splice(oi, 2)[1]) : path.join(ROOT, 'hub', 'stills');
fs.mkdirSync(OUT, { recursive: true });

// ── the source photo: a ribbed gourd and two pebbles, ray-marched ──
function photo(w = 900, h = 600) {
  const px = Buffer.alloc((w * 3 + 1) * h);
  const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z), mix = (a, b, t) => a + (b - a) * t, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smin = (a, b, k) => { const t = cl(0.5 + 0.5 * (b - a) / k); return mix(b, a, t) - k * t * (1 - t); };
  const parts = (x, y, z) => {
    const gx = x + 0.25, a = Math.atan2(z, gx), rib = 0.075 * Math.abs(Math.cos(a * 5));
    const r = Math.hypot(gx, z), gourd = (len(gx, (y - 0.02) * 1.28, z) - 0.92 - rib + 0.22 * Math.exp(-r * r * 9)) * 0.62;
    const t = cl((y - 0.62) / 0.75), sx = gx - 0.3 * t * t, stem = (Math.hypot(sx, z) - mix(0.16, 0.075, t)) * 0.8;
    const st = Math.max(stem, y - 1.3, 0.5 - y);
    const p1 = (len((x - 1.32) / 1.25, (y + 0.42) / 0.8, z - 0.35) - 0.38) * 0.8, p2 = (len((x + 1.62) / 1.1, (y + 0.52) / 0.62, z - 0.55) - 0.33) * 0.62;
    return [gourd, st, p1, p2, y + 0.73];
  };
  const map = (x, y, z) => { const p = parts(x, y, z); return Math.min(smin(p[0], p[1], 0.08), p[2], p[3], p[4]); };
  const L = [-0.55, 0.72, 0.42], n = len(...L); for (let i = 0; i < 3; i++) L[i] /= n;
  const COL = [[232, 112, 38], [92, 120, 62], [240, 196, 178], [38, 84, 120], [226, 178, 150]];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = (i - w / 2) / h * 2, v = -(j - h / 2) / h * 2, d0 = [u * 0.36, v * 0.36 - 0.1, -1], dl = len(...d0), d = d0.map(c => c / dl), o = [0, 0.68, 4.2];
    let t = 2, hit = false, x, y, z;
    for (let s = 0; s < 110 && t < 9; s++) { x = o[0] + d[0] * t; y = o[1] + d[1] * t; z = o[2] + d[2] * t; const m = map(x, y, z); if (m < 0.0015) { hit = true; break; } t += m; }
    let c = [mix(236, 196, cl(0.5 - v / 2)), mix(200, 150, cl(0.5 - v / 2)), mix(176, 140, cl(0.5 - v / 2))];
    if (hit) {
      const e = 0.002, m = map(x, y, z), N = [map(x + e, y, z) - m, map(x, y + e, z) - m, map(x, y, z + e) - m], nl = len(...N) || 1, N1 = N.map(q => q / nl);
      let sh = 1; for (let s = 0.03; s < 3;) { const q = map(x + L[0] * s, y + L[1] * s, z + L[2] * s); sh = Math.min(sh, 9 * q / s); if (sh < 0.01) break; s += Math.max(0.02, q); }
      const ao = cl(map(x + N1[0] * 0.18, y + N1[1] * 0.18, z + N1[2] * 0.18) / 0.18, 0.25), df = Math.max(0, N1[0] * L[0] + N1[1] * L[1] + N1[2] * L[2]) * cl(sh);
      const hx = L[0] - d[0], hy = L[1] - d[1], hz = L[2] - d[2], hl = len(hx, hy, hz), sp = Math.pow(Math.max(0, (N1[0] * hx + N1[1] * hy + N1[2] * hz) / hl), 38) * cl(sh);
      const p = parts(x, y, z), k = p.indexOf(Math.min(...p)), lit = 0.16 * ao + 0.98 * df, fog = k === 4 ? cl((-z - 1) / 3.5) : 0;
      c = COL[k].map((q, a) => mix(q * lit * [1.04, 1, 0.94][a] + (k === 4 ? 0 : sp * 90), c[a], fog));
    }
    const q = j * (w * 3 + 1) + 1 + i * 3; for (let a = 0; a < 3; a++) px[q + a] = cl(Math.pow(cl(c[a] / 255), 0.88) * 255, 0, 255);
  }
  const crcT = Array.from({ length: 256 }, (_, k) => { for (let b = 0; b < 8; b++) k = k & 1 ? 0xEDB88320 ^ (k >>> 1) : k >>> 1; return k >>> 0; });
  const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type), data]); let r = ~0; for (const v of b) r = crcT[(r ^ v) & 255] ^ (r >>> 8); const l = Buffer.alloc(4), e = Buffer.alloc(4); l.writeUInt32BE(data.length); e.writeUInt32BE(~r >>> 0); return Buffer.concat([l, b, e]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(px)), chunk('IEND', Buffer.alloc(0))]);
}

// ── in-page helpers, before every recipe step ──
const PRE = `
  const q = id => document.getElementById(id), w = ms => new Promise(r => setTimeout(r, ms));
  const set = (id, v) => { const e = q(id); if (!e) throw new Error('no #' + id); if (e.type === 'checkbox') { if (e.checked !== v) e.click(); return; }
    e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
  const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const give = (sel, name, type, data) => { const e = document.querySelector(sel), dt = new DataTransfer(); dt.items.add(new File([data], name, { type })); e.files = dt.files; e.dispatchEvent(new Event('change', { bubbles: true })); };
  const sample = async n => (await fetch('/gallery/samples/' + n)).text();
  const seg = (host, v) => document.querySelector('#' + host + ' [data-v="' + v + '"]').click();
`;
const givePhoto = `give('#file-input', 'still-life.png', 'image/png', bytes(PHOTO));`;
// js: the set-up · stage: what is photographed (centre-cropped to 3:2) · crop: how much of it (1 = all) · at: [x, y] centre
// Mote opens a short clip of the photo. A headless Chrome loads it but never paints a hidden <video>, so Mote's own
// frame grabber is handed the same picture from the canvas the clip was recorded from.
const MOTE_VIDEO = `const bmp = await createImageBitmap(new Blob([bytes(PHOTO)])), cv = document.createElement('canvas'); cv.width = 900; cv.height = 600; const g = cv.getContext('2d');
      const rec = new MediaRecorder(cv.captureStream(30), { mimeType: 'video/webm;codecs=vp8', videoBitsPerSecond: 8e6 }), parts = []; rec.ondataavailable = e => parts.push(e.data);
      const t = setInterval(() => { g.drawImage(bmp, 0, 0); }, 33); rec.start(); await w(1500); await new Promise(r => { rec.onstop = r; rec.stop(); }); clearInterval(t);
      give('#file-input', 'still-life.webm', 'video/webm', new Blob(parts));
      const draw = fctx.drawImage.bind(fctx); fctx.drawImage = (v, ...a) => draw(v === video ? cv : v, ...a);`;
const R = {
  fvs:        { page: '/privacy/', js: `const i = new Image(); i.id = 'st'; i.src = '/gallery/samples/fvs-ov-03.svg'; i.style.cssText = 'position:fixed;inset:0;width:900px;height:900px;z-index:9999'; document.body.append(i); await i.decode();`, stage: '#st', crop: 0.9 },
  loom:       { js: `set('sel-canvas-preset', 'Widescreen 3:2'); set('rg-bento-cols', 12); set('rg-bento-rows', 8); set('rg-bento-variety', 0.85); set('ck-show-numbers', false); set('ck-preview-fill', true); await w(900);`, stage: '#grid-preview' },
  trellis:    { from: { page: '/loom/', js: `set('sel-gridtype', 'hexagonal'); await w(900); let b; Organica.download = x => { b = x; }; exportJSON(); return b.text();` },
    js: `give('#file-grid', 'grid.json', 'application/json', PREV); await w(500); seg('seg-shape', 'arctruchet'); await w(500); renderFrameAt(0.3); await w(300);`, stage: '#preview' },
  halide:     { js: givePhoto + `await w(1500); set('sel-scale', '4'); await w(2500);`, stage: '#main-canvas', photo: 1 },
  spore:      { js: `set('sl-spacing', 7); set('sl-size', 9); ` + givePhoto + `await w(1000); triggerRender(); await w(7000);`, stage: '#main-canvas', photo: 1 },
  pollen:     { js: givePhoto + `await w(1000); set('preset-select', 'b:Hatch Flow'); await w(7000);`, stage: '#main-canvas', photo: 1 },
  mote:       { js: MOTE_VIDEO + `await w(2500); set('sel-preset', 'Video colour'); set('sl-size', 3); set('sl-size-max', 7); await w(4000);`, stage: '#stage', photo: 1 },
  warping:    { js: `set('sel-preset', 'Burl wood'); await w(3500);`, stage: '#view-canvas' },
  'camo-turing': { js: `applyPreset('Fingerprints'); await w(500); resetSim(); await w(16000);`, stage: '#gl-canvas' },
  radial:     { js: `set('sel-preset', 'Broken Ring'); await w(1500);`, stage: '#preview-frame svg' },
  komorebi:   { js: `await w(3500);`, stage: '#view-canvas' },
  tunesutra:  { js: `await w(1500); const b = [...document.querySelectorAll('svg')].map(e => e.getBoundingClientRect()).filter(b => b.width > 120 && b.y > 200); return { x: b[0].x - 8, y: b[0].y - 8, width: b[2].right - b[0].x + 16, height: (b[2].right - b[0].x + 16) / 1.5 };` },
  colornet:   { js: givePhoto + `await w(1500); set('sel-preset', 'Pop Halftone'); await w(4500);`, stage: '#view-canvas', photo: 1 },
  livingpath: { js: `await w(1000); const e = q('specEdit'); e.textContent = 'grow'; e.dispatchEvent(new Event('input', { bubbles: true })); set('tbSize', 240); applyPreset('Cahn bold'); await w(3000);`, stage: '#board', crop: 0.52 },
  apostate:   { js: `give('#file-input', 'archivo-black.ttf', 'font/ttf', new Uint8Array(await (await fetch('/shared/vendor/archivo-black.ttf')).arrayBuffer())); await w(1200);
      const e = q('specEdit'); e.textContent = 'Riot'; e.dispatchEvent(new Event('input', { bubbles: true })); set('tbSize', 240); Date.now = () => 58; q('btn-randomize').click(); await w(2500); q('phrases').remove();`, stage: '#board', crop: 0.6 },
  sinew:      { js: `const s = ORGANIC_SEEDS['seed-flower-bloom'].svg.replace(/var\\(--ink\\)/g, '#000'); give('input[type=file]', 'seed.svg', 'image/svg+xml', s); await w(800); q('tgOrig').click(); TECH = 'raster'; applyPreset('Coral'); await w(2500);`, stage: '#board', crop: 0.85 },
  pulsar:     { js: `set('sel-scene', 'Halftone Spin'); await w(800); renderFrameAt(0.4); await w(200); const c = q('preview'), k = document.createElement('canvas'); renderFrameAt(0.4); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); k.id = 'st'; k.style.cssText = 'position:fixed;left:0;top:0;width:900px;height:900px;z-index:9999;background:#fff'; document.body.append(k);`, stage: '#st', crop: 0.95 },
  membrane:   { js: `set('sel-movement', 'figure8'); set('rg-movespeed', 3); await w(14000);`, stage: '#defaultCanvas0', crop: 0.8 },
  vortex:     { js: `set('rg-copies', 800); set('rg-rampdur', 0.5); set('rg-tilt', 35); set('rg-camdist', 900); await w(300); q('btn-playpause').click(); await w(8000);`, stage: '#defaultCanvas0', crop: 0.8, at: [0.5, 0.9] },
  mycel:      { js: `set('f-n', 300); q('btn-scatter').click(); seg('seg-mode', 'spaceColonization'); set('rg-influence', 400); set('rg-kill', 8); set('rg-max-iter', 2000); q('btn-generate').click(); await w(9000);`, stage: '#stage', crop: 0.9 },
  'blob-boundary': { js: `await w(1500);`, stage: '#art' },
  murmur:     { from: { page: '/pollen/', photo: 1, js: `${givePhoto} await w(1000); set('preset-select', 'b:Felt-tip'); await w(6000); exportSVG(); await w(1500); return window._lastSVG;` },
    js: `give('#file-input', 's.svg', 'image/svg+xml', PREV); await w(1500); set('sel-preset', 'b:Shatter'); await w(1100);`, stage: '#main-canvas' },
  undertow:   { js: `give('#file-input', 's.svg', 'image/svg+xml', await sample('warping-marble.svg')); await w(1000); set('sel-preset', 'b:Tide'); await w(2500);`, stage: '#main-canvas' },
  dapple:     { js: `give('#file-input', 's.svg', 'image/svg+xml', await sample('komorebi-palm.svg')); await w(1000); set('sel-preset', 'b:Gust'); await w(2500);`, stage: '#main-canvas' },
  social:     { page: '/hub/', js: `const src = Organica.heroSocial.source('h'); await src.layout(960, 640); src.seek(src.cycleMs * 0.4); const d = document.createElement('div'); d.id = 'st'; d.innerHTML = src.svg(); d.style.cssText = 'position:fixed;left:0;top:0;width:900px;height:600px;z-index:9999'; const v = d.querySelector('svg'); v.setAttribute('width', 900); v.setAttribute('height', 600); document.body.append(d); await w(500);`, stage: '#st' },   // the hub's Social card
  rhizome:    { js: `const N = (id, type, x, y, params) => ({ id, type, x, y, params: params || {} }), E = (a, p, b, t) => ({ id: a + b, from: { node: a, port: p }, to: { node: b, port: t } });
      const D = 'data:image/png;base64,' + PHOTO, z = window.__rhizome;
      z.ctl.setModel(z.migrateModel({ nodes: [N('a', 'image-upload', 0, 160, { dataURL: D }), N('b', 'halide-dither', 330, 0, { preset: 'Mac Classic (Atkinson)' }), N('c', 'pollen-stipple', 330, 330), N('m', 'merge', 660, 160, { inputCount: 2, offsetXStep: 0 })],
        edges: [E('a', 'image', 'b', 'image'), E('a', 'image', 'c', 'image'), E('b', 'svg', 'm', 'in0'), E('c', 'svg', 'm', 'in1')] })); await w(300); z.ctl.fitAll(); await w(16000); z.ctl.fitAll(); await w(500);
      const ns = [...document.querySelectorAll('.nc-node')].map(e => e.getBoundingClientRect()), x0 = Math.min(...ns.map(b => b.x)), x1 = Math.max(...ns.map(b => b.right)), y0 = Math.min(...ns.map(b => b.y)), y1 = Math.max(...ns.map(b => b.bottom));
      const W = Math.max(x1 - x0, (y1 - y0) * 1.5) + 40; return { x: (x0 + x1 - W) / 2, y: (y0 + y1 - W / 1.5) / 2, width: W, height: W / 1.5 };`, photo: 1 },
};

// ── Explorations and reference pages: the page itself, set up and cropped ──
const at = (x, y, w) => `return { x: ${x}, y: ${y}, width: ${w}, height: ${w} / 1.5 };`;
const LOOM_GRID = v => ({ page: '/loom/', js: `set('sel-gridtype', '${v}'); set('sel-canvas-preset', 'Widescreen 3:2'); set('rg-bento-cols', 12); set('rg-bento-rows', 8); set('rg-bento-variety', 0.85); await w(900); let b; Organica.download = x => { b = x; }; exportJSON(); return b.text();` });
const GRID_TEST = `give('#file-json', 'grid.json', 'application/json', PREV); give('#file-image', 'still-life.png', 'image/png', bytes(PHOTO)); await w(900);`;
// scroll to the n-th match of a selector and photograph it
const show = (sel, n = 0, pad = 0) => `const e = [...document.querySelectorAll('${sel}')].filter(e => e.getBoundingClientRect().width > 150)[${n}]; e.scrollIntoView({ block: 'center', behavior: 'instant' }); await w(600);
      const b = e.getBoundingClientRect(), W = Math.max(b.width, b.height * 1.5) + ${pad}; return { x: b.x + (b.width - W) / 2, y: b.y + (b.height - W / 1.5) / 2, width: W, height: W / 1.5 };`;
Object.assign(R, {
  'camo-cells':       { page: '/loom/_test-camo-cells.html', js: `await w(6000);` + at(333, 92, 830) },
  'slice-reposition': { page: '/loom/_test-slice-reposition.html', from: LOOM_GRID('bento'), js: GRID_TEST + `q('btn-render').click(); await w(2500); q('c').scrollIntoView({ block: 'center' }); await w(300);`, stage: '#c', crop: 0.94, photo: 1 },
  'mix-restructure':  { page: '/loom/_test-mix-restructure.html', from: LOOM_GRID('bento'), js: GRID_TEST + `q('btn-render').click(); await w(9000); q('c').scrollIntoView({ block: 'center' }); await w(300);`, stage: '#c', crop: 0.6, photo: 1 },
  'flow-field':       { page: '/explorations/flow-field/', js: `await w(7000);`, stage: '#defaultCanvas0', crop: 0.8 },
  species:            { page: '/explorations/species/', js: `await w(1500);`, stage: '#view', at: [0.5, 0.1] },
  tropism:            { page: '/explorations/tropism/', js: `set('t3-src', 'rings'); await w(1500);` + show('svg', 1) .replace('b.width, b.height * 1.5', 'b.width * 0.9, 0') },
  'masking-tape':     { page: '/explorations/masking-tape/', js: `await w(1000);` + at(600, 300, 700) },
  'roller-lab':       { page: '/explorations/roller-lab/', js: `document.querySelector('[data-tab="design"]').click(); await w(500); set('gen', 'truchet'); q('gen-apply').click(); await w(2500);` + at(680, 110, 500) },
  layout:             { page: '/archive/tunesutra-mockups/layout/', js: at(211, 70, 780) },
  'gradient-panel':   { page: '/archive/tunesutra-mockups/gradient-panel/', js: at(8, 90, 600) },
  'shadow-ink':       { page: '/archive/tunesutra-mockups/shadow-ink/', js: `await w(500);`, stage: '#cv' },
  'shadow-types':     { page: '/archive/tunesutra-mockups/shadow-types/', js: `document.querySelector('[data-v="house"]').click(); await w(2500);` + at(0, 64, 1240) },
  'page-motion':      { page: '/explorations/page-motion/', js: `await w(3000);` + at(33, 332, 676) },
  'hub-bento':        { page: '/archive/hub-bento/', js: `await w(1500);` + at(343, 134, 1088) },
  'fvs-single-file':  { page: '/archive/fvs-single-file/', js: `await w(1500); document.querySelector('button[data-tier="component"]').click(); await w(2500);` + at(345, 400, 560) },
  'genesis-indicators-55': { page: '/archive/genesis-indicators-55/', js: `await w(1500);` + at(102, 161, 1020) },
  'tunesutra-system': { page: '/archive/tunesutra-system/', js: `scrollTo(0, 400); await w(800); const e = [...document.querySelectorAll('svg')].map(e => e.getBoundingClientRect()).filter(b => b.width > 120); return { x: 20, y: e[0].y - 12, width: 900, height: 600 };` },
  'design-system':    { page: '/design-system/', js: `await w(1500); q('buttons').scrollIntoView({ block: 'start', behavior: 'instant' }); await w(800);` + at(255, 305, 450) },
  colour:             { page: '/design-system/colour/', js: show('.org-prose svg', 0, 40) },
  'fvs-rules':        { page: '/design-system/_fvs-rules.html', js: `await w(1500);` + show('svg', 2).replace('w(600)', 'w(2500)') },
  'hero-loops':       { page: '/design-system/_hero-loops.html', js: `await w(3500);` + show('svg', 0).replace('Math.max(b.width, b.height * 1.5)', 'b.height * 1.5') },
  'colour-audit':     { page: '/design-system/_colour-audit.html', js: `await w(1000); scrollTo(0, 640); await w(1500);` + at(130, 90, 660) },
  'stage-shadow':     { page: '/design-system/_stage-shadow.html', js: `document.querySelector('[data-v="pile-riso"]').click(); await w(5000);` + at(480, 235, 380) },
});

// ── Plates: drawn at 900 × 600 on a page that has the tokens and the two typefaces ──
const RED = '#e4412b', BLUE = '#8cb8d9', YELLOW = '#f3c332', GREEN = '#2f9a5b', INK = '#0a0a0a', PAPER = '#f4f1ea';
const plate = (html, o = {}) => ({ page: o.page || '/privacy/', stage: '#st', js: (o.pre || '') + `const d = document.createElement('div'); d.id = 'st'; d.setAttribute('data-theme', 'light');
      d.style.cssText = 'position:fixed;left:0;top:0;width:900px;height:600px;z-index:9999;overflow:hidden;visibility:visible;background:${o.bg || PAPER};color:${INK};font-family:var(--font-display)'; d.innerHTML = ${JSON.stringify(html)}; document.body.append(d); await document.fonts.ready;` + (o.js || '') + `await w(300);` });
const svg = s => `<svg width="900" height="600" viewBox="0 0 900 600">${s}</svg>`;
const range = n => [...Array(n).keys()], git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
const doc = f => fs.readFileSync(path.join(ROOT, 'docs', f), 'utf8');
const word = (x, y, size, t, more = '') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="600" letter-spacing="${-size * 0.03}" ${more}>${t}</text>`;

// each file of the repository's code and docs, its area its size
function treemap() {
  const by = {}; for (const l of git('ls-files', '-s').split('\n')) { const f = l.split('\t')[1]; if (!f || !/\.(js|mjs|css|html|md|py)$/.test(f) || /vendor|^archive/.test(f)) continue; try { (by[f.split('/')[0]] ||= []).push(fs.statSync(path.join(ROOT, f)).size); } catch { /* deleted here, not committed yet */ } }
  const cols = [INK, RED, BLUE, YELLOW, GREEN, '#c9c3b4']; let out = '';
  const cut = (items, x, y, w, h, draw) => { if (items.length < 2) return items[0] && draw(items[0], x, y, w, h);
    const all = items.reduce((a, i) => a + i.v, 0); let a = 0, k = 0; while (k < items.length - 1 && a + items[k].v / 2 < all / 2) a += items[k++].v; if (!k) a = items[k++].v; const t = a / all;
    if (w > h) { cut(items.slice(0, k), x, y, w * t, h, draw); cut(items.slice(k), x + w * t, y, w * (1 - t), h, draw); } else { cut(items.slice(0, k), x, y, w, h * t, draw); cut(items.slice(k), x, y + h * t, w, h * (1 - t), draw); } };
  const dirs = Object.values(by).map(f => ({ v: f.reduce((a, b) => a + b), f })).sort((a, b) => b.v - a.v);
  dirs.forEach((d, i) => { d.c = cols[i % cols.length]; });
  cut(dirs, 20, 20, 860, 560, (d, x, y, w, h) => cut(d.f.sort((a, b) => b - a).map(v => ({ v })), x + 3, y + 3, Math.max(1, w - 6), Math.max(1, h - 6), (f, x, y, w, h) => { out += `<rect x="${x + 0.75}" y="${y + 0.75}" width="${Math.max(0.5, w - 1.5)}" height="${Math.max(0.5, h - 1.5)}" fill="${d.c}"/>`; }));
  return svg(out);
}
// commits per day, a column a week
function calendar() {
  const n = {}; git('log', '--format=%ad', '--date=short').trim().split('\n').forEach(d => { n[d] = (n[d] || 0) + 1; });
  const days = Object.keys(n).sort(), t0 = Date.parse(days[0]), wd = (new Date(t0).getUTCDay() + 6) % 7, weeks = Math.ceil(((Date.parse(days.at(-1)) - t0) / 864e5 + 1 + wd) / 7), s = Math.min(780 / weeks, 480 / 7), x0 = (900 - s * weeks) / 2, y0 = (600 - s * 7) / 2, top = Math.max(...Object.values(n));
  return svg(range(weeks * 7).map(i => { const d = new Date(t0 + (i - wd) * 864e5).toISOString().slice(0, 10), v = n[d] || 0; return `<circle cx="${x0 + s * (Math.floor(i / 7) + 0.5)}" cy="${y0 + s * (i % 7 + 0.5)}" r="${v ? s * (0.16 + 0.32 * Math.sqrt(v / top)) : 2}" fill="${v ? RED : INK}"/>`; }).join(''));
}
// a square per decision in the ledger, a ring per question still open
function ledger() {
  const t = doc('DESIGN-DECISIONS.md'), open = (t.match(/^\| O-\d+ \|/gm) || []).length, done = (t.match(/^\| 20\d\d-\d\d-\d\d \| \*\*/gm) || []).length, n = open + done, c = Math.ceil(Math.sqrt(n * 1.5)), s = 820 / c, y0 = (600 - s * Math.ceil(n / c)) / 2;
  return svg(range(n).map(i => { const x = 40 + s * (i % c), y = y0 + s * Math.floor(i / c), m = s * 0.14; return i < open ? `<circle cx="${x + s / 2}" cy="${y + s / 2}" r="${s * 0.3}" fill="none" stroke="${RED}" stroke-width="${s * 0.13}"/>` : `<rect x="${x + m}" y="${y + m}" width="${s - 2 * m}" height="${s - 2 * m}" fill="${INK}"/>`; }).join(''));
}
const CONTROLS = `<div style="display:grid;gap:22px;justify-items:start;zoom:1.7"><button class="org-btn org-btn--primary">Export</button><button class="org-btn">Save</button><label class="check-row org-switch"><input type="checkbox" checked><span>Show in menu</span></label><input type="range" min="0" max="100" value="62" style="width:180px"></div>`;
const CSS = `for (const f of ['panel', 'shell']) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/shared/' + f + '.css'; document.head.append(l); await new Promise(r => { l.onload = r; }); }`;
Object.assign(R, {
  'control-audit': plate(`<div style="position:absolute;inset:0;display:grid;place-items:center">${CONTROLS}</div>`, { bg: '#ffffff', pre: CSS,
    js: `d.querySelectorAll('button, label, input[type=range]').forEach(e => { const b = e.getBoundingClientRect(), m = document.createElement('div'); m.style.cssText = 'position:absolute;border:1.5px solid ${RED};left:' + (b.x - 8) + 'px;top:' + (b.y - 8) + 'px;width:' + (b.width + 16) + 'px;height:' + (b.height + 16) + 'px';
      const t = document.createElement('span'); t.textContent = Math.round(b.width / 1.7) + ' × ' + Math.round(b.height / 1.7); t.style.cssText = 'position:absolute;left:100%;top:50%;transform:translateY(-50%);margin-left:14px;white-space:nowrap;font:500 20px var(--font-mono);color:${RED}'; m.append(t); d.append(m); });` }),
  'dark-audit': plate(`<div style="position:absolute;inset:0;display:grid;grid-template-columns:1fr 1fr">${['light', 'dark'].map(t => `<div data-theme="${t}" style="display:grid;place-items:center;background:var(--paper);color:var(--ink)">${CONTROLS}</div>`).join('')}</div>`, { pre: CSS }),
  'doc-vision': plate('<img src="/favicon.svg" width="440" height="440" style="position:absolute;left:230px;top:80px">', { bg: YELLOW }),
  'doc-roadmap': plate(svg([[7, INK, 0], [4, INK, 1], [3, INK, 2]].map(([n, c, k]) => range(n).map(i => `<rect x="${90 + k * 250}" y="${510 - i * 66}" width="220" height="50" rx="25" ${k === 0 ? `fill="${c}"` : k === 1 ? `fill="${RED}"` : `fill="none" stroke="${c}" stroke-width="4"`}/>`).join('')).join('')), { bg: BLUE }),
  'doc-tools': plate('<div id="m" style="position:absolute;inset:0;display:grid;grid-template-columns:repeat(5,1fr);grid-template-rows:repeat(5,1fr);gap:6px;padding:6px"></div>', { bg: INK,
    js: `await Promise.all(${JSON.stringify(Object.keys(R).slice(0, 25).filter(n => n !== 'social'))}.concat('social').map(n => { const i = new Image(); i.src = '/hub/stills/' + n + '.webp'; i.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;min-height:0'; d.querySelector('#m').append(i); return i.decode(); }));` }),
  'doc-design-decisions': plate(ledger()),
  'doc-session-log': plate(calendar()),
  'doc-release': plate(svg([[150, 90, 'none'], [385, 130, 'none'], [700, 170, RED]].map(([x, r, f]) => `<circle cx="${x}" cy="300" r="${r}" fill="${f}" stroke="${f === 'none' ? INK : f}" stroke-width="6"/>`).join('') + `<circle cx="150" cy="300" r="22" fill="${INK}"/><circle cx="385" cy="300" r="66" fill="${INK}"/>`), { bg: '#ffffff' }),
  'doc-repo-structure': plate(treemap()),
  'doc-design-system': plate(`<div style="position:absolute;left:60px;top:18px;font-size:400px;font-weight:600;letter-spacing:-.05em;line-height:1.1">Aa</div><div style="position:absolute;left:590px;top:62px;font:400 250px/1.2 var(--font-mono)">a</div>
    <div style="position:absolute;left:60px;right:60px;bottom:60px;display:flex;gap:12px">${[INK, '#ffffff', RED, BLUE, YELLOW, GREEN].map((c, i) => `<i style="flex:1;height:96px;background:${c};border-radius:${[0, 4, 8, 16, 32, 48][i]}px"></i>`).join('')}</div>`),
  'doc-ui-shell': { page: '/shared/_template.html', keep: 1, js: `await w(1500); ` + at(760, 0, 740) },
  'doc-ui-copy': plate(svg(['Save', 'Export', 'Reset'].map((t, i) => word(60, 210 + i * 165, 190, t, `fill="${i === 1 ? RED : INK}"`)).join('')), { bg: '#ffffff' }),
  'doc-animation-system': plate(svg([   // the six patterns, one cell each
    [70, 50, 30, 12].map((r, i) => `<circle r="${r + 20}" fill="${['#f0b5a9', '#ec8a78', '#e8654f', RED][i]}"/>`).join(''),
    [0, 1, 2, 3].map(i => `<ellipse cy="${-75 + i * i * 15}" rx="${30 - i * 3}" ry="${22 + i * 9}" fill="${INK}" opacity="${0.15 + i * 0.28}"/>`).join(''),
    `<path d="M0 0${range(90).map(i => { const a = i * 0.21, r = i * 0.95; return `L${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`; }).join('')}" fill="none" stroke="${GREEN}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
    range(38).map(i => { const a = i * 2.39996, r = 14 * Math.sqrt(i); return `<circle cx="${(r * Math.cos(a)).toFixed(1)}" cy="${(r * Math.sin(a)).toFixed(1)}" r="${(8 - i * 0.14).toFixed(1)}" fill="${INK}"/>`; }).join(''),
    range(7).map(i => `<path d="M-95 ${-66 + i * 22}q24 -26 48 0t48 0t48 0t48 0" fill="none" stroke="#3f7fb0" stroke-width="7" stroke-linecap="round"/>`).join(''),
    [88, 62, 36].map((r, k) => `<circle r="${r}" fill="none" stroke="${k === 1 ? RED : INK}" stroke-width="16" stroke-dasharray="${r * 1.05} ${r * 1.05}" transform="rotate(${k * 47})"/>`).join(''),
  ].map((s, i) => `<g transform="translate(${150 + (i % 3) * 300} ${155 + (i > 2) * 290})">${s}</g>`).join(''))),
  'doc-social-export': plate('', { page: '/hub/', bg: '#d8d3c6', js: `const src = Organica.heroSocial.source('g'); let x = 45; for (const [a, b] of [[4, 5], [9, 16], [1, 1], [16, 9]]) { const W = { 4: 190, 9: 150, 1: 190, 16: 235 }[a], H = W * b / a; await src.layout(W * 4, H * 4); src.seek(src.cycleMs * 0.45);
      const h = document.createElement('div'); h.innerHTML = src.svg(); const v = h.querySelector('svg'); if (!v.getAttribute('viewBox')) v.setAttribute('viewBox', '0 0 ' + W * 4 + ' ' + H * 4); v.setAttribute('width', W); v.setAttribute('height', H); const u = new Image(); u.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(v)); u.style.cssText = 'position:absolute;left:' + x + 'px;top:' + (300 - H / 2) + 'px'; d.append(u); await u.decode(); x += W + 15; }` }),
});

const names = args.length ? args : Object.keys(R);
const bad = names.filter(n => !R[n]); if (bad.length) { console.error('No recipe: ' + bad.join(', ')); process.exit(2); }
if (names.length > 7) {   // four side by side
  const lanes = [[], [], [], []]; names.forEach((n, i) => lanes[i % 4].push(n));
  const codes = await Promise.all(lanes.map(l => new Promise(r => spawn(process.execPath, ['--experimental-websocket', '--no-warnings', fileURLToPath(import.meta.url), '--out', OUT, ...l], { stdio: 'inherit' }).on('exit', r))));
  process.exit(codes.some(Boolean) ? 1 : 0);
}
const PHOTO = names.some(n => R[n].photo || R[n].from?.photo) ? photo().toString('base64') : '';
const P = await openChrome({ timeoutMs: 400000 }); let failed = 0;
await P.cdp('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
const run = (r, prev) => P.ev((r.photo ? `const PHOTO = '${PHOTO}';` : '') + (prev ? `const PREV = ${JSON.stringify(prev)};` : '') + r.js, PRE);
for (const n of names) {
  const r = R[n];
  try {
    let prev = '';
    if (r.from) { await P.goto(r.from.page, 'document.readyState === "complete"'); await P.sleep(1200); prev = await run(r.from); if (!prev) throw new Error('nothing from ' + r.from.page); }
    await P.goto(r.page || `/${n}/`, 'document.readyState === "complete"'); await P.sleep(1200);
    const clip = await run(r, prev);
    const c = await P.ev(`const s = document.createElement('style'); s.textContent = ${!!r.keep} ? '' : '.org-floatbar, .org-header, #zoom-hud, .zoom-hud, .org-notice, .nc-bar { visibility: hidden !important }'; document.head.append(s); await w(150);
      const clip = ${JSON.stringify(clip || null)}; if (clip) return clip;
      const e = ${JSON.stringify(r.stage || 'body')}.split(',').map(x => [...document.querySelectorAll(x)].find(e => e.getBoundingClientRect().width > 100)).find(Boolean); if (!e) throw new Error('no stage'); const b = e.getBoundingClientRect();
      const k = ${r.crop || 1}, at = ${JSON.stringify(r.at || [0.5, 0.5])}; let cw = b.width * k, ch = cw / 1.5; if (ch > b.height * k) { ch = b.height * k; cw = ch * 1.5; }
      return { x: b.x + (b.width - cw) * at[0], y: b.y + (b.height - ch) * at[1], width: cw, height: ch };`, PRE);
    const [sx, sy] = await P.ev('return [scrollX, scrollY]'); c.x += sx; c.y += sy;   // a clip counts from the top of the document
    let buf, quality = 82;
    do { const s = await P.cdp('Page.captureScreenshot', { format: 'webp', quality, captureBeyondViewport: false, clip: { ...c, scale: W / c.width } }); buf = Buffer.from(s.result.data, 'base64'); quality -= 8; }
    while (buf.length > MAX_KB * 1024 && quality > 20); fs.writeFileSync(path.join(OUT, n + '.webp'), buf);
    console.log(`${n}  ${Math.round(buf.length / 1024)} KB  from ${Math.round(c.width)}×${Math.round(c.height)}`);
  } catch (e) { failed++; console.log(`${n}  FAILED  ${e.message}`); }
}
await P.close(failed ? 1 : 0);
