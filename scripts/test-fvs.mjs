#!/usr/bin/env node
// Every FVS headless suite at once. Usage: scripts/test-fvs.sh [--only a,b] [--jobs N] [--list] [--verbose]
// Each suite already brings its own static server + headless Chrome on throwaway ports, so they run side by
// side; the two-mode boards (clean mouse / held side button) run as two jobs. Prints one line per job with its
// time, the full output of any job that failed, and exits 1 if one did. The pre-commit hook runs a subset.
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const node = (script, ...args) => [process.execPath, ['--experimental-websocket', '--no-warnings', `scripts/${script}`, ...args]];
// heaviest first: the long jobs start at once, the short ones fill in around them
const JOBS = {
  // the UI runner's journeys J1–J4 share one page (in order); D and the 120 variants V split off
  'ui-journeys':        node('test-fvs-ui.mjs', '--only', 'J1,J2,J3,J4'),
  'ui-v0':              node('test-fvs-ui.mjs', '--only', 'V', '--shard', '0/4'),
  'ui-v1':              node('test-fvs-ui.mjs', '--only', 'V', '--shard', '1/4'),
  'ui-v2':              node('test-fvs-ui.mjs', '--only', 'V', '--shard', '2/4'),
  'ui-v3':              node('test-fvs-ui.mjs', '--only', 'V', '--shard', '3/4'),
  'ui-design':          node('test-fvs-ui.mjs', '--only', 'D'),
  'boards-clean':       node('test-fvs-boards.mjs', '--only', 'clean'),
  'boards-held':        node('test-fvs-boards.mjs', '--only', 'held'),
  'boards-extra':       node('test-fvs-boards.mjs', '--only', 'extra'),
  'figure-board-clean': node('test-figure-board.mjs', '--only', 'clean'),
  'figure-board-held':  node('test-figure-board.mjs', '--only', 'held'),
  'figure-board-dark-clean': node('test-figure-board.mjs', '--only', 'clean', '--theme', 'dark'),
  'figure-board-dark-held':  node('test-figure-board.mjs', '--only', 'held', '--theme', 'dark'),
  'element-units':      node('test-fvs-element-units.mjs'),
  'generate':           node('test-fvs-generate.mjs'),
  'lookalikes':         node('test-fvs-lookalikes.mjs'), // Generate folds what looks the same for this Element (Oct 21, 2026)
  'aspect':             node('test-fvs-aspect.mjs'),     // a Rectangle Element: its cells take its box, half turns only (Oct 23, 2026)
  'dark-audit':         node('test-dark-audit.mjs'),     // every opted-in page, light + dark, against scripts/dark-audit-baseline.json (Oct 25, 2026)
  'photo':              node('test-fvs-photo.mjs'),
  'versions':           node('test-fvs-versions.mjs'),   // saved versions by content, Replace; the Symbol's own Palette (Oct 26, 2026)
  'element-undo':       node('test-fvs-element-undo.mjs'),   // every Element edit a step for ⌘Z / Undo (Oct 26, 2026)
  'rectangle':          node('test-fvs-rectangle.mjs'),   // the Rectangle cell: Portrait / Landscape, presets, Free (Oct 26, 2026)
  'tile':               node('test-fvs-tile.mjs'),   // Component › Tile: Layout, Offset, On top, Tile seamlessly, Gap below 0 (Oct 26, 2026)
  'symbol-grid':        node('test-fvs-symbol-grid.mjs'),   // the live Symbol grid, Square cells, social formats, Loom's ranges (Oct 27, 2026)
  'symbol-cells':       node('test-fvs-symbol-cells.mjs'),   // a Component's Cells on the Symbol: One cell · In proportion · Its grid size, cut (Oct 27, 2026)
  'symbol-repeat':      node('test-fvs-symbol-repeat.mjs'),   // Fit › Repeat: a Component's copies along a long cell (Nov 26, 2026, backlog 1.4)
  'symbol-in-context':  node('test-fvs-symbol-in-context.mjs'),   // a Symbol cell's Element edited in place (Nov 30, 2026, docs/FVS-IN-CONTEXT.md)
  'symbol-order':       node('test-fvs-symbol-order.mjs'),   // front / back in a Symbol (Dec 1, 2026, docs/FVS-SYMBOL-CONTROL.md §1)
  'symbol-clip':        node('test-fvs-symbol-clip.mjs'),   // Fit / Anchor / Clip to cell on the selection, Clip per cell (Dec 1, 2026, docs/FVS-SYMBOL-CONTROL.md §2)
  'symbol-free':        node('test-fvs-symbol-free.mjs'),   // free layers: Detach / Back to the grid (Dec 1, 2026, docs/FVS-SYMBOL-CONTROL.md §3)
  'symbol-palette-slot': node('test-fvs-symbol-palette-slot.mjs'),   // the Symbol's Palette by slot — Keep own colours (Dec 1, 2026)
  'symbol-cell-colour': node('test-fvs-symbol-cell-colour.mjs'),   // the colours of what a Symbol cell holds, in context (Dec 2, 2026)
  'symbol-overlap-selection': node('test-fvs-symbol-overlap-selection.mjs'),   // Overlap & blend on the selected cells only (Dec 2, 2026)
  'symbol-suggest':     node('test-fvs-symbol-suggest.mjs'),   // Suggest / More like this from the Symbol's own contents (Oct 27, 2026)
  'symbol-boards':      node('test-fvs-symbol-boards.mjs'),   // several Symbols on the Symbol board, Delete + Undo, reload, `current` read forward (Oct 27, 2026)
  'zones':              node('test-fvs-zones.mjs'),   // engine/11-zones: named selectors, whenFromCells, applyZones (Oct 27, 2026)
  'selection':          node('test-fvs-selection.mjs'),   // Symbol Selection: dot, drop target, Arrange, Save, Lock, Clear (Oct 28, 2026)
  'segment':            node('test-fvs-segment.mjs'),   // Element: Segment's bar = the line's own stroke where it folds (Wave, Repeat, a thick bar) (Oct 29, 2026)
  'social-export':      node('test-social-export.mjs'),   // shared/social-export.js + mp4.js: stills, MP4 reels, the ZIP (Nov 25, 2026 — docs/SOCIAL-EXPORT.md)
  'pulsar-social':      node('test-pulsar-social.mjs'),   // Pulsar › Export › Social on shared/social-export.js (Nov 25, 2026)
  'hero-social':        node('test-hero-social.mjs'),   // the eight home-hero loops as social sources, shared/hero-social.js (Nov 25, 2026)
  'hub-social':         node('test-hub-social.mjs'),   // the hub's Social: a loop exported for posting (Nov 25, 2026)
  'hub-tools':          node('test-hub-tools.mjs', 'hub'),   // the hub's cards, the Show in menu switches (Dec 23, 2026)
  'hub-tools-home':     node('test-hub-tools.mjs', 'home'),   // the tools menu on the home: 0, 2, all active at four widths (Dec 23, 2026)
  'open-url':           node('test-fvs-open-url.mjs'),   // Open by URL + the Library view's Copy link (Nov 25, 2026)
  'project-file-clean': node('test-fvs-project-file-clean.mjs'),   // an opened .fvs file: shape checked, colours cleaned, no __proto__ (pre-launch review, Dec 4, 2026)
  'store-unsent':       node('test-store-unsent.mjs'),   // shared/store.js: rows written but not uploaded when the page changes, kept (Dec 3, 2026)
  'store-library-unsent': node('test-store-library-unsent.mjs'),   // the seed library too: an edit, a delete, the sets (Dec 4, 2026)
  'projects':           node('test-fvs-projects.mjs'),   // Projects: the boards per Project, Project 1 migration, the library across Projects (Nov 26, 2026)
  'fvs-social':         node('test-fvs-social.mjs'),   // Export › Social: stills in the four sizes, one ZIP (Nov 25, 2026)
  'reopen':             node('test-fvs-reopen.mjs'),   // a saved Component / Element opens with its Shading and Clip (Dec 2, 2026)
  'layer-duplicate':    node('test-fvs-layer-duplicate.mjs'),   // Element: Duplicate a layer — the copy above it, the edited one (Oct 29, 2026)
  'figure-symbols':     node('test-fvs-figure-symbols.mjs'),   // Figure ← Symbol: one Figure per filled Symbol, synced; the Figure tab waits for a filled Symbol (Oct 29, 2026)
  'figure-symbol-vars': node('test-fvs-figure-symbol-vars.mjs'),   // a Symbol's Figure: a variation's own Canvas / Grid, every rule node on it and its variations, recent Element changes via nodes (Oct 30, 2026)
  'symbol-from-variation': node('test-fvs-symbol-from-variation.mjs'),   // a Symbol's Figure / variation double-clicked → the Symbol step; a draft Symbol 1.a born at its first edit (Oct 30, 2026)
  'compose-set': node('test-fvs-compose-set.mjs'),   // a saved Set on a Compose cell = an Arrange of its items, the rail's Sets group (O-54, Nov 17, 2026)
  'brush':              node('test-fvs-brush.mjs'),       // Symbol Brush: take a rail tile, paint, turn / flip on a click again, Esc (Oct 28, 2026)
  'symmetry':           node('test-fvs-symmetry.mjs'),   // Zones › Symmetry: 12 wallpaper groups + rosettes, invariance (Oct 27, 2026)
  'continuity':         node('test-fvs-continuity.mjs'),   // Zones › Continuity: edge matching along a walk (Oct 27, 2026)
  'drive':              node('test-fvs-drive.mjs'),
  'tape':               node('test-fvs-tape.mjs'),   // Pattern · masking tape: the tape keys, the Pattern of before unchanged, Rays, Contour (Dec 5, 2026)   // Zones › Field and Rhythm: signals, walks (Oct 27, 2026)
  'generated':          node('test-fvs-generated.mjs'),   // Suggest › Use generated components: in memory, badge, confirm + save (Oct 27, 2026)
  'paper-tile':         node('test-fvs-paper-tile.mjs'),   // Paper › Element as one <pattern>: same tiles, few nodes (Oct 26, 2026)
  'palette-shading':    node('test-fvs-palette-shading.mjs'),   // a TuneSutra palette taken whole: shading drawn, edited, saved as new (Nov 20, 2026)
  'pipeline':           node('test-fvs-pipeline.mjs'),   // paper, textures and inks from Element to gallery, saved, Symbol (Oct 26, 2026)      // Style = Photo: Normal · Tone · Dither from the Palette, self-contained files (Oct 23, 2026)
  'axes':               node('test-fvs-axes.mjs'),       // every rule × grid × axis frozen (Tropism Phase 1)   // Component: one Generate after another = a fresh one
  'qa':                 node('test-fvs-qa.mjs'),
  'figure-graph':       node('test-figure-graph.mjs'),
  'figure-eval':        node('test-figure-eval.mjs'),
  'regression':         node('regression.mjs'),
  'rhizome':            node('test-rhizome.mjs'),   // the other node-canvas consumer
  'atlas':              node('capture-fvs-atlas.mjs', '--check'),   // design-system/_fvs-rules.html = the engine's rules
};
// groups, so a caller can name a suite rather than its jobs
const GROUPS = { boards: ['boards-clean', 'boards-held', 'boards-extra'], 'figure-board': ['figure-board-clean', 'figure-board-held'],
  'figure-board-dark': ['figure-board-dark-clean', 'figure-board-dark-held'],
  ui: ['ui-journeys', 'ui-v0', 'ui-v1', 'ui-v2', 'ui-v3', 'ui-design'] };

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
if (process.argv.includes('--list')) { console.log(Object.keys(JOBS).join('\n') + '\n(groups: ' + Object.keys(GROUPS).join(', ') + ')'); process.exit(0); }
const VERBOSE = process.argv.includes('--verbose');
const only = (arg('only', '') || '').split(',').filter(Boolean).flatMap(n => GROUPS[n] || [n]);
const unknown = only.filter(n => !JOBS[n]);
if (unknown.length) { console.error(`Unknown job: ${unknown.join(', ')} (see --list)`); process.exit(2); }
const names = only.length ? Object.keys(JOBS).filter(n => only.includes(n)) : Object.keys(JOBS);
const LIMIT = Math.max(1, +arg('jobs', 0) || Math.min(6, Math.floor(os.cpus().length / 2)));

const t0 = Date.now(), results = [], queue = [...names];
const pad = (s, n) => (s + ' '.repeat(n)).slice(0, Math.max(n, s.length));
function runOne(name) {
  const [cmd, args] = JOBS[name], start = Date.now();
  return new Promise(resolve => {
    const p = spawn(cmd, args, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
    p.on('close', code => {
      const r = { name, code, secs: (Date.now() - start) / 1000, out };
      // the suite's own last verdict line (PASS — n/m, All N cases match…)
      const verdict = out.trim().split('\n').reverse().find(l => /PASS|FAIL|ERROR|match|passed|failed/i.test(l)) || '';
      console.log(`${code === 0 ? '✓' : '✗'} ${pad(name, 20)} ${r.secs.toFixed(1).padStart(6)}s  ${verdict.trim().slice(0, 90)}`);
      results.push(r); resolve();
    });
  });
}
async function worker() { while (queue.length) await runOne(queue.shift()); }
console.log(`FVS suites: ${names.length} job${names.length === 1 ? '' : 's'}, ${LIMIT} at a time\n`);
await Promise.all(Array.from({ length: Math.min(LIMIT, names.length) }, worker));

const failed = results.filter(r => r.code !== 0);
for (const r of (VERBOSE ? results : failed)) console.log(`\n──── ${r.name} (exit ${r.code}) ────\n${r.out.trim()}`);
console.log(`\n${failed.length ? 'FAIL' : 'PASS'} — ${results.length - failed.length}/${results.length} jobs in ${((Date.now() - t0) / 1000).toFixed(1)}s` +
  ` (sum of job times ${results.reduce((a, r) => a + r.secs, 0).toFixed(0)}s)`);
process.exit(failed.length ? 1 : 0);
