#!/usr/bin/env node
// The hub's tool stills (hub/stills/<tool>.webp, Dec 23, 2026): one picture per tool, made BY the tool.
// Each recipe opens the real page in a headless Chrome with a throwaway profile, sets it up, and photographs its
// stage at 3:2. The photo tools share one source picture (a still life ray-marched here, so there is no licence to
// clear); the animators open real exports from gallery/samples/.
// Usage: node --experimental-websocket scripts/hub-stills.mjs [--out dir] [tool …]     (no tool = all, 4 at a time)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';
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
  rhizome:    { js: `const N = (id, type, x, y, params) => ({ id, type, x, y, params: params || {} }), E = (a, p, b, t) => ({ id: a + b, from: { node: a, port: p }, to: { node: b, port: t } });
      const D = 'data:image/png;base64,' + PHOTO, z = window.__rhizome;
      z.ctl.setModel(z.migrateModel({ nodes: [N('a', 'image-upload', 0, 160, { dataURL: D }), N('b', 'halide-dither', 330, 0, { preset: 'Mac Classic (Atkinson)' }), N('c', 'pollen-stipple', 330, 330), N('m', 'merge', 660, 160, { inputCount: 2, offsetXStep: 0 })],
        edges: [E('a', 'image', 'b', 'image'), E('a', 'image', 'c', 'image'), E('b', 'svg', 'm', 'in0'), E('c', 'svg', 'm', 'in1')] })); await w(300); z.ctl.fitAll(); await w(16000); z.ctl.fitAll(); await w(500);
      const ns = [...document.querySelectorAll('.nc-node')].map(e => e.getBoundingClientRect()), x0 = Math.min(...ns.map(b => b.x)), x1 = Math.max(...ns.map(b => b.right)), y0 = Math.min(...ns.map(b => b.y)), y1 = Math.max(...ns.map(b => b.bottom));
      const W = Math.max(x1 - x0, (y1 - y0) * 1.5) + 40; return { x: (x0 + x1 - W) / 2, y: (y0 + y1 - W / 1.5) / 2, width: W, height: W / 1.5 };`, photo: 1 },
};

const names = args.length ? args : Object.keys(R);
const bad = names.filter(n => !R[n]); if (bad.length) { console.error('No recipe: ' + bad.join(', ')); process.exit(2); }
if (names.length > 7) {   // four side by side
  const lanes = [[], [], [], []]; names.forEach((n, i) => lanes[i % 4].push(n));
  const codes = await Promise.all(lanes.map(l => new Promise(r => spawn(process.execPath, ['--experimental-websocket', '--no-warnings', fileURLToPath(import.meta.url), '--out', OUT, ...l], { stdio: 'inherit' }).on('exit', r))));
  process.exit(codes.some(Boolean) ? 1 : 0);
}
const PHOTO = names.some(n => R[n].photo || R[n].from?.photo) ? photo().toString('base64') : '';
const P = await openChrome({ timeoutMs: 170000 }); let failed = 0;
await P.cdp('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
const run = (r, prev) => P.ev((r.photo ? `const PHOTO = '${PHOTO}';` : '') + (prev ? `const PREV = ${JSON.stringify(prev)};` : '') + r.js, PRE);
for (const n of names) {
  const r = R[n];
  try {
    let prev = '';
    if (r.from) { await P.goto(r.from.page, 'document.readyState === "complete"'); await P.sleep(1200); prev = await run(r.from); if (!prev) throw new Error('nothing from ' + r.from.page); }
    await P.goto(r.page || `/${n}/`, 'document.readyState === "complete"'); await P.sleep(1200);
    const clip = await run(r, prev);
    const c = await P.ev(`const s = document.createElement('style'); s.textContent = '.org-floatbar, .org-header, #zoom-hud, .zoom-hud, .org-notice, .nc-bar { visibility: hidden !important }'; document.head.append(s); await w(150);
      const clip = ${JSON.stringify(clip || null)}; if (clip) return clip;
      const e = ${JSON.stringify(r.stage || 'body')}.split(',').map(x => [...document.querySelectorAll(x)].find(e => e.getBoundingClientRect().width > 100)).find(Boolean); if (!e) throw new Error('no stage'); const b = e.getBoundingClientRect();
      const k = ${r.crop || 1}, at = ${JSON.stringify(r.at || [0.5, 0.5])}; let cw = b.width * k, ch = cw / 1.5; if (ch > b.height * k) { ch = b.height * k; cw = ch * 1.5; }
      return { x: b.x + (b.width - cw) * at[0], y: b.y + (b.height - ch) * at[1], width: cw, height: ch };`, PRE);
    let buf, quality = 82;
    do { const s = await P.cdp('Page.captureScreenshot', { format: 'webp', quality, captureBeyondViewport: false, clip: { ...c, scale: W / c.width } }); buf = Buffer.from(s.result.data, 'base64'); quality -= 8; }
    while (buf.length > MAX_KB * 1024 && quality > 20); fs.writeFileSync(path.join(OUT, n + '.webp'), buf);
    console.log(`${n}  ${Math.round(buf.length / 1024)} KB  from ${Math.round(c.width)}×${Math.round(c.height)}`);
  } catch (e) { failed++; console.log(`${n}  FAILED  ${e.message}`); }
}
await P.close(failed ? 1 : 0);
