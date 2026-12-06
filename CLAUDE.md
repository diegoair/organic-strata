# CLAUDE.md — Organica Project Memory

> This file is read by Claude at the start of every session.  
> It contains all the context needed to work on this project without re-explaining.  
> Keep it updated as the project evolves.

---

## Who

**Diego** — designer/artist, founder of a design and art studio.

---

## What

**Organica** is two things simultaneously:
1. Diego's visual language system
2. A series of tools to develop, generate, automate and deploy multiple languages.

This is a creative tool, made for designers and artists to experiment with and compose new visual languages.
It is designed to reduce the gap between the raster world and the vector world — which is why most outputs are a vector format that can find their way into the physical world through screenprint and traditional printing, across media and formats.

---

## The Methodology

Core principle: a visual system is a **grammar** — rules that generate infinite variations while remaining coherent.

Modules in Organica:
- **Form** — seeds, elements, components, patterns and symbols. Vector shapes that enable and define the mark.
- **Canvas** — the space where the language is created
- **Grid** — composer of grids used to constrain the canvas
- **Color** — a series of tools to handle different palette methodologies and colour combinations
- **Typography** — a tool to define and create typography
- **Motion** — a series of animation engines
- **Scale** — vector-first, screen to mural
- **Rhizome** — a node-based canvas that chains the other tools into a pipeline, composing a full flexible visual system end to end

---

## The Tools (Live)

One line each — the full description of every tool (what shipped when, the controls, the export paths) is in
[`docs/TOOLS.md`](docs/TOOLS.md); the per-tool manual, where there is one, is linked. All live at
`theorganicalanguage.vercel.app/<path>/`. Single-file vanilla unless noted.

| Tool | Path | What it is · what to know before touching it |
|---|---|---|
| **Home** | `/` | The public home (Nov 24, 2026, from the mockup's direction C): hero carousel = five of the eight FVS loops, H A G E F (`Organica.hero.HOME`, Nov 26, 2026; all eight on `/design-system/_hero-loops.html`), one per slide (`shared/hero.js` + `hero-carousel.js`), then the method, the live rule demo, five principles, the chain, the two launch tools (FVS, TuneSutra). Header = shared `.org-header` + `.org-header__links`, no tools menu. |
| **Hub** | `/hub/` | The home before Nov 24, 2026, now the owner's (owner-only gate, `noindex`, from the account menu): hero = one FVS loop per visit (rotation; the stipple word is the fallback), live sketch gallery, the what/why, the mega menu; **Social** (Nov 25, 2026): a loop exported for posting — four sizes × stills / one-loop video, one ZIP (`shared/hero-social.js`, `docs/SOCIAL-EXPORT.md` §6c). |
| **Spore** | `/spore/` | Generative stippling from images, SVG mark library. Screen/Print export, per-ink Plates. [SPORE.md](docs/SPORE.md) |
| **Pollen** | `/pollen/` | Advanced blue-noise stippling (core in `shared/pollen-engine.js`, shared with Mote). Screen/Print, Plates. [POLLEN.md](docs/POLLEN.md) |
| **Living Path** | `/livingpath/` | Font-only: type-tester canvas → effect stack (`shared/pathfx.js`, raster + instant vector tiers) → OTF; glyph editor, variable-font masters/axes, UFO + designspace export; `.lvp` v6 projects. [LIVINGPATH.md](docs/LIVINGPATH.md) |
| **Sinew** | `/sinew/` | The generic SVG / seed half of Living Path's `shared/pathfx.js` engine; no font. Carries the Rhizome "Sinew Preset" bridge. |
| **Apostate** | `/apostate/` | From-scratch reimplementation of typoclast.com's font deformation (fixed 27-slider pipeline, .otf + .svg). Shares **zero code** with `pathfx.js` by decision. Own-surface variant. |
| **Halide** | `/halide/` | Photo → true 1-bit dither (FS / Atkinson / Bayer / threshold), background removal, crop, traced SVG. Screen/Print. [HALIDE.md](docs/HALIDE.md) |
| **Komorebi** | `/komorebi/` | Dappled light, one static Canvas2D frame (WebGL rewrite Jul 27, 2026 — manual §§5/9/10/13 describe the old GPU tool). Tone-band SVG with `organica` metadata. [KOMOREBI.md](docs/KOMOREBI.md) |
| **Camo Turing** | `/camo-turing/` | GPU (WebGL2/Three.js) Gray-Scott reaction-diffusion, layers, anisotropic diffusion, animal presets. [CAMO-TURING.md](docs/CAMO-TURING.md) |
| **Warping** | `/warping/` | Domain-warped noise / Worley patterns (wood, marble, cells, level curves), Canvas2D, tone-band SVG. [WARPING.md](docs/WARPING.md) |
| **Loom** | `/loom/` | Constraint-driven layout-grid engine (Kiwi solver or parametric per generator) → Universal JSON Model → HTML/SVG/PNG/Figma. **ES modules.** Screen/Print with real bleed. [LOOM.md](docs/LOOM.md) |
| **Membrane** | `/membrane/` | Point-set growth driven by a Movement pattern, accumulated trail, vector SVG from recorded frames. ES modules (`js/`). |
| **Vortex** | `/vortex/` | 3D conical helix with its own perspective camera (deliberately not `createZoomPan`), seeded, redraws each frame. ES modules (`js/`). |
| **Organic Visual System** (FVS; was *Flexible Visual System* until Nov 25, 2026 — the visible name changed, `/fvs/`, code and docs keep FVS) | `/fvs/` | Element → Component → Symbol → Figure grid/rule engine on step boards; the Figure is a node graph on `Organica.nodeCanvas`. **ES modules in `fvs/js/` + `fvs/fvs.css`** (never the archive — Critical Rule); gates `scripts/test-fvs.sh`. [FVS.md](docs/FVS.md) (§11 module rules, §13 boards), Tropism plan [FVS-TROPISM.md](docs/FVS-TROPISM.md). **Projects** (Nov 26, 2026, §14): the boards per Project (`project.js`, IndexedDB), *Your projects* home (`home.js`) |
| **Colornet** | `/colornet/` | Luminance-band channel separation + recolour, per-channel transform, AM screening; one `buildPlan()` feeds preview and every export. Screen/Print, plates. |
| **Blob Boundary** | `/blob-boundary/` | GSAP MorphSVG mask morph over a live-classified dot lattice. |
| **Radial** | `/radial/` | The Book of Shapes radial family: polar field × 7 render modes, pure vector; core in `shared/radial.js`. |
| **Pulsar** | `/pulsar/` | Motion over Radial: parameter tracks, seamless-loop WebM, `renderFrameAt(tNorm)` serves preview/PNG/video. |
| **Mycel** | `/mycel/` | Mycelial growth by space colonisation from Roots, SVG/PNG. |
| **Mote** | `/mote/` | Video / webcam → stipple (`shared/pollen-engine.js`), 3 coherence modes, frame-accurate offline encoder, batch social sizes, kiosk mode. |
| **Murmur** | `/murmur/` | A Pollen / Spore / Halide Screen SVG export, animated — every mark on a spring (`shared/swarm.js`, parser `shared/marks-svg.js`). [MURMUR.md](docs/MURMUR.md) |
| **Undertow** | `/undertow/` | Warping's SVG export, animated — tone-band vertices on one displacement field (`shared/bandfield.js`), seamless by construction. [UNDERTOW.md](docs/UNDERTOW.md) |
| **Dapple** | `/dapple/` | Komorebi's SVG export, animated — Undertow's twin tuned to light through leaves. [DAPPLE.md](docs/DAPPLE.md) |
| **Gallery** | `/gallery/` | The development test gallery (not a tool): reachable only from the design system, signed-in, `noindex`, size-budgeted — see the Critical Rule. |
| **Organic Palette** (was *TuneSutra* until Nov 25, 2026 — the visible name changed; `/tunesutra/`, code and docs keep TuneSutra) | `/tunesutra/` | Where colours are made, on the Hue × tone model (`shared/hue-tone.js`, redesigned Nov 20, 2026): tabs Your palettes · Make (from a colour / an image) · Explore (Palettes — the 1,130-palette library in Supabase `palettes` · Swatches · Moods) · How colour works; the editor (2–9 colours on a generated house, tints, contrast, Gradient + Shadow). Its saved palettes are the suite's palette library. [TUNESUTRA.md](docs/TUNESUTRA.md) |
| **Rhizome** | `/rhizome/` | Node workflow canvas chaining the tools (native nodes + iframe bridges), on the shared `Organica.nodeCanvas`. **ES modules.** [RHIZOME.md](docs/RHIZOME.md) |
| **Trellis** | `/trellis/` | Phase 1 test: fills and animates an imported Loom grid (`shared/shapes.js`). |

---

## Repo Structure

The layout and the rules it carries. Every file's full description (APIs, load order, history) is in
[`docs/REPO-STRUCTURE.md`](docs/REPO-STRUCTURE.md) — read it before touching a `shared/` module.

```
organic-strata/            ← GitHub diegoair/organic-strata (private)
├── index.html · 404.html  ← the public home · error page (Page template, public, FVS field)
├── hub/index.html         ← the owner's hub (the home until Nov 24, 2026)
├── <tool>/index.html      ← one folder per tool (Tools table); single-file vanilla unless below
├── loom/ · rhizome/ · membrane/ · vortex/   ← native ES modules: index.html + js/
├── fvs/                   ← index.html + fvs.css + js/ (ES modules; js/engine/ = model, no DOM UI — docs/FVS.md §11)
│                            + _test-regression.html and the *-baseline.json files the headless suites read
├── tunesutra/             ← + collections.js (DATA), house.js (the figure: a seeded house from FVS shapes)
├── gallery/ + samples/    ← the test gallery (budget: gallery/budget.json)
├── archive/               ← frozen: hub-bento/, fvs-single-file/, genesis-indicators-55/ (never edited)
├── shared/                ← cross-tool system, named by role (no organica- prefix); JS global window.Organica.*
│   ├── tokens.css (load FIRST) · shell.css (Tool template) · page.css + prose.css (Page template)
│   ├── header.css/.js · tools.js · panel.css · floatbar.css · icons.js/.css · pattern-init.js · auth*.js · store.js
│   ├── core.js            ← download, presets, Figma, contour tracer, zoom/pan, colour utils — never re-implement
│   ├── seeds.js           ← the 13 Base Seeds as DATA (window.ORGANIC_SEEDS / ORGANIC_FORMS), was genesis/forms.js
│   ├── color.js · palette.js/.css · noise.js · shapes.js · radial.js · pathfx.js · pollen-engine.js
│   ├── swarm.js · marks-svg.js · bandfield.js · recorder.js · mp4.js · social-export.js · hero-social.js · canvas.js · seeds-panel.js/.css · fvs-field.js/.css
│   ├── node-canvas.js/.css (FVS Figure + Rhizome) · print-size.js · print-size-panel.js · plate-export.js
│   ├── hero.js · hero-carousel.js · hero-loop.js · hero-player.js · hero-loops/*.js · hero/*.json   ← the home hero's FVS loops: one player, one file per loop, loaded on demand
│   ├── monogram.js        ← the logo mark: the 0rganic4 monogram, plays on hover of .org-header__logo (every page with the header, loaded before tools.js; favicon = its open rosette)
│   ├── vendor/            ← third-party (see THIRD-PARTY-NOTICES.md)
│   └── _template.html     ← start a new tool from this
├── scripts/               ← check.py (pre-commit), ds-audit.py, templates.py, test-fvs.sh (every FVS suite), smoke.py, test-*.mjs
├── docs/                  ← manuals (FVS, LOOM, RHIZOME, …), TOOLS.md, REPO-STRUCTURE.md, SESSION-LOG.md (older notes),
│                            DESIGN-SYSTEM.md, DESIGN-DECISIONS.md (ledger), UI-SHELL.md, UI-COPY.md, RELEASE.md, ROADMAP.md
├── vercel.json            ← routing + headers; NO comment keys (schema rejects them)
├── LICENSE · THIRD-PARTY-NOTICES.md
└── CLAUDE.md              ← this file
```

---

## Technical Stack

| Layer | Technology |
|---|---|
| Frontend | Vanilla HTML/CSS/JS — no framework, no build step |
| Modules | Mostly single-file per tool; Loom and Rhizome are native ES modules |
| Animation | The archived Genesis catalog: pure CSS `@keyframes`. Blob Boundary: vendored **GSAP** + MorphSVG. Radial/Pulsar/Warping/Komorebi/Camo Turing/Membrane/Vortex: own `requestAnimationFrame` redraw loops |
| SVG processing | All client-side now — `Organica.traceContours` (rectilinear contour tracer in `shared/core.js`), used by Komorebi/Warping/Halide/Colornet. The old Python/OpenCV/vtracer backend went with Strata (Aug 26, 2026) |
| Vendored libs | GSAP + MorphSVG (Blob Boundary), Kiwi.js (Loom), Three.js (Camo Turing), Paper.js (FVS shape geometry), opentype.js + Manrope (Membrane/Camo Turing text seeds), p5.js (Membrane, CDN) — see `THIRD-PARTY-NOTICES.md` |
| Deployment | Vercel (team slug `studiorann`), no build step |
| Repository | GitHub — `diegoair/organic-strata` (private) |
| Design integration | Figma (manual now, direct push in roadmap) |

---

## Critical Rules — Never Break These

- **Design tokens — mandatory, every new development.** Never hardcode a font-size, spacing (padding/margin/gap), radius, or UI-chrome colour — use the matching token from `shared/tokens.css` (`--fs-*`, `--space-*`, `--radius-*`, `--ink`/`--paper`/`--panel`/`--mid`/`--accent`/`--border`/`--border-strong`/`--tool`/`--accent-warm`/`--danger`/`--track-bg`). The surface palette (`--ink` … `--border`) has defaults in the token file now — a tool declares only `--tool` plus the rare override. If the value you need doesn't exist on any existing scale, **stop and ask before adding a new token** — don't invent one silently and don't fall back to a raw px/hex "just this once." Live reference with every token and component, rendered from the real CSS: `/design-system/` (linked from the hub). Full narrative + Figma mapping: `docs/DESIGN-SYSTEM.md`. Two real exceptions, not loopholes: (1) a tool's own **content** colour (Halide's ink/paper for the dithered image, Pollen's point colour) is user data, not design-system chrome — don't tokenise it just because it happens to default near `--ink`/`--paper`; (2) a genuine pill/stadium shape (`border-radius` = half the element's height, e.g. a toggle switch) isn't a corner radius — forcing it onto `--radius-sm/md/lg` flattens the capsule. Typography specifically: **two typefaces, split by role** (since Sep 29, 2026): **Space Grotesk** (`--font-display`) for display, H1–H5, buttons/controls, numbers and panel labels/titles (the mono is ~20% wider); **IBM Plex Mono** (`--font-mono`) for everything else (H6/overline, body, caption, panel hints, code). `--font` is the inherited default and points at the mono; never name a typeface directly, never a third one. Wix Madefor Display and Manrope stay vendored as fallbacks (Manrope also for the text seeds' glyph outlines via opentype.js). Canvas text reads `--font` at draw time (see `shared/glyph-editor.js`).
- **Icons and motion — tokens, not literals** (Oct 2, 2026, after the UI audit; `docs/audit-2026-10/`). **Icons**: never paste an inline `<svg>` for a chrome icon — add the drawing to `shared/icons.js` (16 grid, `currentColor`, no stroke attributes) and use `Organica.icons.get()` or `data-icon`; never type `× + ↑ ↓ ✓ ▾` as an icon; one meaning per name (refresh = run again, reset = defaults, close = dismiss, trash = delete, eraser = clear). **Motion**: durations and easings are `--dur-instant/fast/base/slow/settle/reveal/stagger` and `--ease-standard/out/glide/overshoot-soft/overshoot/in-out` — no raw ms or `cubic-bezier`, list the properties (never `transition: all`), animate `transform`/`opacity` not `width`; reduced motion collapses the tokens to 1ms. **Cursors**: a system keyword first; a custom one is an SVG drawn black on a white outline, `url(…) <x> <y>, <keyword>` (DESIGN-SYSTEM.md *Cursors*, check.py). **Behaviour**: a destructive button carries `data-armed` (`Organica.armed`); an icon-only button has an `aria-label` and no `title` in the floatbar; ⌘/Ctrl +−0 stay the browser's.
- **Design-system agent — consult before, review after** (Oct 2, 2026). The design system has a steward: the `design-system` subagent (`.claude/agents/design-system.md`, also `/ds`). It measures, advises and documents — and it is the **content designer** too: every visible string (section title, label, button, option, placeholder, toast, `aria-label`) follows `docs/UI-COPY.md` (one concept one word, one word one meaning, sentence case, visible label = accessible name; a new term or a rename = Diego). It never decides (new token / component / exception / glossary term = Diego) and never edits tool or shared code. **Three gates for any UI work:** (1) **CONSULT before building** — a new tool, panel section, control, component, icon, motion, or anything that seems to need a value the scale doesn't have: ask it for the build brief (what exists, which classes / `Organica.*` calls / tokens to use, the gaps that are Diego's to decide) and build from that; skip only for a change that touches no UI or re-uses a pattern already in the same file. (2) **REVIEW before the local commit** — `python3 scripts/ds-audit.py --diff` must add no raw values (exit 0), and for a change that adds UI the agent reviews the diff; a BLOCK is fixed before committing. (3) **DOCUMENT after it ships** — the agent updates `docs/DESIGN-SYSTEM.md`, the `/design-system/` entry, `shared/tokens.json` and the ledger. The ledger is `docs/DESIGN-DECISIONS.md` (open questions for Diego · decisions · standing exceptions · audit log): read it before proposing anything, and put every owner decision there, not only in a session note.
- **Both themes — mandatory, every new component, token and style** (Diego, Sep 29, 2026). Anything new must work in light AND dark (`<html data-theme="dark">`, see DESIGN-SYSTEM.md §5b) before it ships: a new colour token gets a light value in the THEMES light rule AND a dark value in the dark rule of `shared/tokens.css` (contrast-checked: text ≥ 4.5:1, boundaries ≥ 3:1 on dark `--paper`/`--panel`); a new component uses only tokens, never a raw hex; shadows/scrims are `rgba(0,0,0,…)`, never an `--ink` mix; a colour that feeds blend-mode maths (e.g. `difference`) is a fixed value, not a theme token; work surfaces (the sheet, previews, galleries of results) stay light via `.org-stage` / `data-theme="light"`; canvas/export colours come from `Organica.contentColor()`. Verify by toggling the header moon button and by running `/design-system/_dark-audit.html`; a new design-system entry must render in both.
- **FVS is developed in `fvs/js/` (ES modules) + `fvs/fvs.css`, never in the archive** (Diego, Oct 6, 2026). The single-file version is frozen at `archive/fvs-single-file/` for reference only. Before adding FVS code read `docs/FVS.md` §11: import only from earlier files, reach a later file through `hooks.*` (and `provide()` it there), a variable written from another file goes on `rt`, Figure code stays in its lazy files, `fvs/js/engine/` stays free of DOM UI (check.py "fvs engine") — it reads controls only through the panel reader (`pv` / `pc` / `pr` / `val`) and shares run-time values on `live`, never `ctrl()` or a top-level `let`. Gates: `scripts/regression.sh` + `scripts/test-fvs-qa.sh`.
- **Shared code** — `shared/core.js` owns download, preset storage + legacy migration, Figma postMessage, colour hex validation, the rectilinear contour tracer and zoom/pan. Don't re-implement these in a tool; if one needs different behaviour, extend the core
- **Test gallery — a development log, kept light** (Diego, Oct 1, 2026). `/gallery/` records the tests we run: one tile = one real export (from `gallery/samples/`) + one animator preset — or, since Oct 2, 2026, a **still** tile (`kind: 'still'`, the export drawn as it is) when the test is about the export itself — + a date and a note, listed in its Test log. It is reachable **only from the design system** (`#test-gallery`) — never from the tools menu or the hub (`scripts/check.py` fails if another page links to it) — is `noindex` and signed-in. **Keep it small**: the budget is `gallery/budget.json` (≤24 tiles, ≤3 MB of samples in total — raised from 16 / 2 MB on Oct 6, 2026 for the FVS overlap & blend tests, on Diego's request — ≤300 KB per sample, ≤40 KB page), enforced by `scripts/check.py` and shown on the page; a sample no tile uses fails the check. Add a tile when a test is worth keeping; retire old ones rather than raising the budget, and raise it only deliberately.
- **New tool or page — start from its template, never from a neighbour** (three templates, decided Oct 2, 2026; live reference `/design-system/#templates`). **Tool** (canvas + right panel + floatbar, on `shell.css`): start from `shared/_template.html`. **Page** (header + one scrolling column, on `shared/page.css` — `body.org-page` > `.org-page__col`, `--wide`, `--full`): start from Privacy (reading) or Admin (data); a page **never** links `shell.css` (it pins the body and the page cannot scroll). **Auth card**: sign-in only. A tool whose surface `shell.css` cannot describe is an *own-surface variant* of Tool (Apostate, FVS, Rhizome), listed with its reason in `scripts/templates.py`. After adding a page run `python3 scripts/templates.py` — it regenerates `design-system/templates.json` (what the reference renders; never type a page list) — and `scripts/check.py` fails if a page's skeleton stops matching its template (sheet order, mobile gate first, `#panel` last in `#app`, floatbar a child of body, no Export in the header, dark opt-in) or the JSON is stale. A deliberate deviation is an entry in that script's `OWN_SURFACE` / `OWN_LAYOUT` / `ALLOW` plus a line in `docs/DESIGN-DECISIONS.md` §3. Contract: `docs/UI-SHELL.md`
- **Genesis is retired** (Diego, Nov 22, 2026): the tool is gone, `/genesis/*` redirects to `/fvs/`; its seed data lives on as `shared/seeds.js`, its 55-form catalog + `animations.css` are frozen in `archive/genesis-indicators-55/`. The user seed library (`Organica.store.library`) and `base_seeds` stay.
- **localStorage keys** — always `organica.<tool>.<thing>`. When renaming a key, migrate forward and **leave the legacy key in place** (user presets/forms are real work); never delete it in the same release
- **`shared/seeds.js`** — treat as data. A new base seed = one `window.ORGANIC_SEEDS['seed-<slug>']` entry (`label / type / tags / bbox / svg`); the SVG must paint `fill="var(--ink)"` / `stroke="var(--ink)"` and carry no `class`. Keep it byte-aligned with the `base_seeds` DB row (DB wins). Every tool renders it static
- **Color in SVG forms** — always `fill: var(--ink)` / `stroke: var(--ink)`, never hardcode hex
- **Internal links** — always relative (`/fvs/`, `/loom/`), never absolute Vercel URLs
- **New base seeds** — add a `window.ORGANIC_SEEDS` entry in `shared/seeds.js` (see the rule above) + the matching `base_seeds` DB row. Motion belongs to Pulsar / the tool's own engine — see ANIMATION-SYSTEM.md

---

## Animation System — Quick Reference

6 patterns, each maps to real physics:

1. **Internal Pressure** — `scale` + asymmetric `cubic-bezier` → breath, heartbeat, lung
2. **Gravity + Viscosity** — `translateY` + `scaleY` → drops, honey, lava
3. **Growth by Tracing** — `stroke-dashoffset` → vine, roots, tree rings
4. **Collective Behaviour** — staggered `animation-delay` + goo filter → swarm, metaballs
5. **Environmental Forces** — continuous `translate`, `linear` easing → wind, tide, sedimentation
6. **Differential Rotation** — counter-spinning layers at different speeds → orbit, shard rotation

Duration range `1.4s–14s` maps to real-world time scales. See `docs/ANIMATION-SYSTEM.md` for full detail.

These 6 originated as Genesis's hand-typed CSS `@keyframes`. **Pulsar** maps 4 of them (Pulse / Bloom / Drift / Orbit) onto Radial's parameter tracks; Membrane / Vortex / Blob Boundary each embody one physically. **Murmur** / the hub hero (`shared/swarm.js`) map all 6 onto a mark field as one-click Motion modes. *(Soul rebuilt all 6 parametric on GSAP + 2 new patterns, but was removed Aug 31, 2026 — see `docs/archive/SOUL.md`.)* The taxonomy is still the reference; the delivery is no longer CSS-only.

---

## Output Formats Diego Produces

- Tavole grafiche / composition studies
- Posters (print + digital)
- Web pages (animated SVG)
- Branding systems for clients
- Mural schemas (large format, scale-agnostic vector)
- Art installations (generative animation loops)

---

## Release Workflow

Full detail: [`docs/RELEASE.md`](docs/RELEASE.md). In short: **local first, preview second, prod last.**

1. Build + test locally (no-store dev server, browser pane). Every FVS headless suite at once: `scripts/test-fvs.sh` (~3.5 min, side by side; `--only regression,boards`, `--list`). The pre-commit hook runs the suites the staged paths need — regression, Rhizome, Figure board, step boards, the rule atlas — in one parallel call. For FVS rules and UI, the rule atlas (`/design-system/_fvs-rules.html`, `--only atlas` keeps it equal to the engine) and the design system are the reference; when a doc and the code disagree, fix the doc in the same change.
2. **UI changed?** `python3 scripts/ds-audit.py --diff` (no new raw values) and the design-system agent's REVIEW — see the Critical Rule.
3. **Local commit only** when a release is ready to test — never push at this stage. The tracked pre-commit hook runs `scripts/check.py` (`vercel.json` schema guard, JSON, JS syntax, local refs, icons registry, page templates, css-lint, copy apostrophes). Enable once per clone: `scripts/install-hooks.sh`.
4. Preview gate: push to `staging`, run `python3 scripts/smoke.py <preview-url>`.
5. **Only on "commit in prod" / "porta in prod"**: push `main`.
6. After every prod push: Vercel MCP `list_deployments` must show READY, then `python3 scripts/smoke.py` (CI's `deploy-verify.yml` also runs it). A successful git push does not prove the deploy worked. CI (`ci.yml`) re-runs check + regression on every push.
7. **End of every working day — the test log + closing gate** (Diego, Oct 9, 2026). Add the day to the **Organica test log** artifact (`https://claude.ai/artifact/FsEoGMwKmWeKinrXfUhvyh`, data in its `db`, never republish the page for it): one `commits/<short sha>` doc per commit of the day (`day` · `n` · `time` · `kind` · `group` · `title` · `test` = a concrete "try this" · `links` [prod path or doc] · `done:false` · `note:''`) + one `days/<YYYY-MM-DD>` doc (`base` · `head` · `prod` · `gate` · `summary`), via one `ArtifactData` batch. For a day that touched the FVS Figure, also run `scripts/gate-figure.sh <base>` and write that day's manual checklist into `docs/FIGURE-GATE.md` §3. Before adding a day, read the previous day's `note` fields: a note = a bug to fix or a ledger question.

---

## Roadmap Priorities

*The original numbered phases (mid-2026) have largely landed and are folded into shipped tools; this is the current picture. Priorities themselves are Diego's call — see `docs/ROADMAP.md` for the full narrative.*

- **Done / shipped** — Genesis depth (unified library + save/load + SVG/PNG export + bezier Edit); the pattern family (Warping, Camo Turing, Radial, Flexible Visual System Symbols) covering what "Phase 4 — pattern engine" pointed at; the Motion engine (Pulsar over Radial; each generative tool also carries its own); the workflow layer (Rhizome).
- **Figma push** — the shared `Organica.sendToFigma` channel works (`figma-plugin/code.js` listens for `'organica-svg'`), but the Figma **button was removed product-wide** (the tools' comments say so); only **Radial** and **FVS** still show *Send to Figma* — keep them or drop them to match is Diego's call (checked Oct 25, 2026).
- **Output pipeline** — print PDF, mural schema, installation loop. Still open.
- **Opening to test users** — desktop-only gate + Vercel Analytics shipped; still open: access control for external testers, error monitoring, a feedback channel, and the cross-browser pass (see Backlog).

---

## Open Questions (Decisions Pending)

- **Typography** — Living Path (font/path modification, OTF export) is the type module in practice. Still open: is there a role for type *inside* the visual language beyond specimen/lettering — a Genesis-style generative type system?
- **Colour** — TuneSutra (harmony rules + garment preview), Colornet (channel separation), and the shared Palette component now cover this. The old "3 Genesis palettes" framing is retired; still open: how the tools' palettes stay coherent with each other across a whole system.
- **Client workflow** — what does the Organica handoff look like for a client branding project? Still open.
- **Mural scale** — largest format needed? DPI requirements? Still open.

---

## Backlog

- **FVS Symbol — more control over what sits in it** (Diego, Nov 30, 2026; after edit in context, `docs/FVS-IN-CONTEXT.md`). Three asks, to analyse and plan before building (design-system CONSULT first):
  1. ~~**Front / back in a Symbol**~~ **Done Dec 1, 2026** (`cell.z`, ⌥↑ / ⌥↓; `docs/FVS-SYMBOL-CONTROL.md` §1): decide which cell's content is on top where contents overlap (Overflow, Overlap, spans): a per-cell order, as Component Edit's Bring forward / Send backward (cell `z`), for the selection.
  2. ~~**Clip to cell, Fit (Stretch, Fixed, Cover…) per cell or per selection**~~ **Done Dec 1, 2026** (§2): each applies to the selected cells only; it acts on the whole Symbol only when everything is selected (⌘A). Check today's floatbar Fit / Clip group and its target rules first.
  3. ~~**Detach from the grid**~~ **Done Dec 1, 2026** as free layers (§3, + photo or SVG as a free layer): take an Element, a Component or a selection off the grid and place it freely by drag and drop (a free-placed layer over the Symbol: position, size, rotation; export, Figure, Suggest and Undo must follow).
  4. **Layers in the Symbol** (Diego, Dec 1, 2026: *manca il layer in symbol quando si vuole lavorare su un gruppo o sul singolo element o component* — later): to analyse first. Either a Layers list of the Symbol (each content and each saved selection a row: click picks the group or the one Element / Component, drag reorders front / back over `cell.z`, `docs/FVS-SYMBOL-CONTROL.md` §1) or the full Element Layers section on a selected cell (today add / delete / role hide there) — which one is Diego's call.

- **From the home-hero loops built with FVS — to analyse in a new session** (Diego, Nov 24, 2026). The full list is in `explorations/home-mockups/NOTES.md` § "Next — the to-do list" (local, uncommitted), with the friction points 1–21 it comes from. Four headings: **(1) FVS** — overlap in a Component, fill a shape with a Component, repeat along a span, Symbols beyond the grid (row heights, an Element as cell mask, stack), an oval Circle, the lost layer look and the unapplied Rectangle box, lettering, re-fit to a new format, open a piece by URL; **(2) automatic animation** — FVS Motion on the model, a transition library from the loops, a loop as data, seamless by construction, format-aware layouts, one capture harness; **(3) social export** — one `shared/social-export.js` (4:5 · 9:16 · 1:1 · 16:9 stills PNG + SVG, reels = one cycle via WebCodecs + a small MP4 writer, one ZIP), as prototyped in `explorations/home-mockups/ig-export.*`; **(4) everything else** — which passed loops go on the home, what leaves `explorations/`, the uncommitted FVS fix, Safari / Firefox, Range requests in the dev server, credits for the references. **Costed and ordered** (Nov 24, 2026) in the same file, § "Backlog with cost-benefit": Tier 0 (the FVS cell-ink fix commit, `look.w` lost, Rectangle box on one cell, small copy), Tier 1 (social export, open by URL, repeat along a span, shapes), Tier 2 (loop as data + player → FVS Motion, overlap by rule, pattern fill, lettering); O-98 answered Nov 25, 2026 (oval Circle, Wedge Quarter turned 45°, Component Edit Colour hint built; lettering moved after the last tier).

- **Tropism v2** (plan `docs/FVS-TROPISM.md`, O-76 answered Oct 23, 2026): **T2 Photo** built (Normal · Tone · Dither; later Across the Component, Stipple, Bands); **T3** Image / Field signals + Walks, **T4** Offset / Stretch → Glide, **T5** Layers follow the rule — test page `explorations/tropism/` first, nothing planned in the tool; T1 Ink and T6 Structures dropped.

- **FVS Component — rules that reach colour and layers** (Diego, Oct 13, 2026: *leave the rules as they are, we combine colour rules and layer rules later*). Today a rule decides only each cell's turn · flip · size; the ink comes from Colour by (the cell's position) and Layer colour variants, and every layer turns with the Element. Ideas on the table: (1) **colour follows the rule** — a Colour by option where each cell's ink follows its turn / flip; (2) **rules per layer** — choose which layers a rule turns. Now planned in **Tropism** (Phase 3a Ink, 3d Layers). Reference: `docs/FVS.md` §5.4, the rule atlas `/design-system/_fvs-rules.html`.

- ~~**FVS Phase D — one board per project**~~ **Done Nov 26, 2026 as FVS Projects** (docs/FVS.md §14) — the rest of this item is history. (O-67 a; Diego, Oct 11, 2026: *on the backlog until we finish all the 4 steps*). A project = one board holding its Elements, Components, Symbols and Figures; the step buttons navigate that one board. The *project* (what it is, how it is saved and opened) needs its own plan and Diego's answers first. Phases A–C (New element, Delete on parts, a Palette per Element, Generated components per Element) shipped Oct 11, 2026.

- **Cloud sync (Supabase)** — auth + per-user persistence, shipped 2 Sep 2026. Project `dgzxsqdrktqgpnewxtwf` ("Organica", eu-west-1). Client is the vendored `@supabase/supabase-js` UMD; `shared/supabase.js` (`Organica.sb`, config inline — anon key is public, RLS is the guard) → `shared/auth.js` (`Organica.auth`, Google OAuth + magic link, **client-side auto-gate**: any page loading `auth.js` needs a session; `/sign-in` `/privacy` `/terms` are public, `window.ORGANICA_PUBLIC` opts out) → `shared/auth-badge.js` (avatar + name → dropdown menu: email, **Admin** [owner only], **Delete my account** (`delete_own_account` RPC), Sign out — self-mounts into `.org-header`, reads `user.user_metadata.full_name`/`.avatar_url`) → `shared/store.js` (`Organica.store(tool)` aka `Organica.presetStore` — sync `read()`/`write()` over a localStorage cache + `pull()`/`push()`/`onSync()`; `Organica.store.library` for Genesis). **Tables** (all RLS on): `presets (user_id, tool, name, data jsonb, pk(user_id,tool,name))` + `seeds (user_id, seed_id, name, svg, type, gen_type, gen_params, data jsonb)` — policy "own rows" (ALL), granted to `authenticated`, no `anon` read. `base_seeds (seed_id, name, slug, svg, type, gen_type, gen_params, data jsonb, position)` — policy "read all" (SELECT), granted to `anon`+`authenticated`, **no write policy/grant** so only the project owner edits it (dashboard / MCP). **Uniform id scheme (2 Sep):** every seed id is **`seed-<handle>`** — `handle` = the kebab slug for the 19 Base Seeds (`seed-breath`, `seed-drop-fall`, `seed-square`, `seed-arc`, …), a short base36 token for user seeds (`newSeedId()` in `genesis/index.html`). Every set id is **`set-<handle>`** (`set-base` built-in; `newSetId(name)` for user sets). No more `organic-N` / `basic-*` / `user-<ts>` / `set_*`. `genesis/index.html` `migrateLibrary()` has `LEGACY_ID_MAP` + `remapId`/`remapSetId` that rewrite any stale localStorage blob on load; `pollen` keeps a `remapPointType()` shim for old `g:<n>` presets. The 19 Base Seeds live in `base_seeds` keyed by `seed-<slug>`; `shared/seeds.js` `ORGANIC_FORMS`/`ORGANIC_LABELS` (keyed by the same id; the 13 organic ones — the 6 procedural ones went with Genesis, Nov 22, 2026) is the first-paint/offline fallback and must stay byte-aligned with the table — **all 19 names lowercase**, `slug` is the id minus the `seed-` prefix, `data->>'id'`/`'name'`/`'slug'` mirror the columns; DB wins. User seed library (`Organica.store.library`, FVS + Colornet; was Genesis's) = one row per seed in `seeds` + set structure in `presets` `tool='library' name='meta'`; the old `name='__blob__'` row is a dead migration fallback, safe to `delete` later. **Admin** (`/admin/`, owner-only client gate `u.id === '997a1f53-…'`): calls `security definer` RPCs `admin_overview` / `admin_user_detail(uuid)` / `admin_delete_user(uuid)` / `admin_allow_email(text,text)` / `admin_revoke_email(text)` / `admin_list_allowed` (each raises `forbidden` unless `is_owner()`), + `delete_own_account()` (any user), + `before_user_created(jsonb)` Auth Hook that rejects emails not in `allowed_emails` (owner always allowed). Keep-alive: **GitHub Action** `.github/workflows/keepalive.yml`.
  - **Font:** `shared/tokens.css` self-hosts Manrope via `@font-face` on `shared/vendor/manrope-variable.ttf` — the Google Fonts `@import` was removed (it leaked visitor IP to Google on every public page).
  - **Diego to do (dashboard, one-time):** Auth → turn off "Allow new sign-ups"; Auth → Hooks → enable **Before User Created** → `public.before_user_created`; add tester emails via `/admin/` Allowlist; fill the real controller/imprint/`[contact email]`/`[city]` placeholders in `privacy/` + `terms/`.
  - **Open item:** **"to continue to …supabase.co"** on Google sign-in — unverified OAuth app on a non-owned domain; fix = Supabase **custom auth domain** (Pro + an owned domain), cosmetic, deferred.

- **Versioned script URLs — the old code once after a deploy** (seen Dec 3, 2026, Diego: add to the backlog). `vercel.json` serves `/shared/*.js` and `/fvs/js/*` with `max-age=300, stale-while-revalidate=86400`, so a browser can run the previous deploy's scripts once right after a push (seen live: the FVS tab ran the old `shared/store.js` without `flushNow`). A version in the script URL (`?v=<sha>` or a hashed name, set at deploy since there is no build step) or a shorter `stale-while-revalidate` would close it. To analyse: how the ES modules' own `import` paths carry the version (FVS, Loom, Rhizome), and the cost to the cache. Diego's call, nothing changed yet.

- **Exports and AI — rights notice, ownership mark, optional SVG scramble** (Diego, Dec 4, 2026: *something in the export so that if someone puts it in an AI it won't work and the AI can't copy it*; Diego: add to the backlog). Said plainly first: no file format stops a model from seeing and redrawing a work (an SVG is text, even easier to read). What helps, strongest first: (1) **a machine-readable AI-training / text-and-data-mining opt-out** (EU DSM Directive Art. 4 needs it machine-readable): SVG `<metadata>` with rights, author, licence and the prohibition (beside the existing `organica` metadata block of Komorebi / Warping / FVS), PNG iTXt chunks with the IPTC / XMP `plus:DataMining` field (the canvas writes no metadata, so the chunks are inserted into the PNG bytes before saving, no library); a legal ground, not a technical block; (2) **an invisible ownership mark** (a seeded signature in the geometry or pixels) to prove a file came from Organica; (3) **optional SVG scramble** (paths merged / split / shuffled, names and groups stripped): harder to extract or edit, but a client too, so opt-in, never the default. Left out: Glaze / Nightshade-style poisoning (model-specific, fragile, heavy in the browser, adds noise to clean print vectors) and hidden "AI, refuse this" text (ignored). One hook: every export goes through `Organica.download` (`shared/core.js`), so it lands once for every tool. To decide (Diego): which of 1–3, the notice's wording and author / licence fields, a per-export switch or always on; a new Export control means a design-system CONSULT. Nothing built yet.

- **Dark mode — every tool is opted in** (Oct 1, 2026: all production pages; hub, design system, Pollen, Loom, Flexible Visual System, Murmur, Spore had it earlier). Not opted in: `explorations/*` (dev pages) and the `design-system/_*` dev pages. Headless runner since Oct 25, 2026: `scripts/test-dark-audit.sh` (33 opted-in pages, light + dark, ~2.5 min) against `scripts/dark-audit-baseline.json` — fails when a page gets worse; in `test-fvs.sh` (`dark-audit`) and the pre-commit hook when a shared CSS file changes; `--detail` lists every finding, `--record` re-records. The baseline's debt: the home manifesto's dim words (by design, scroll reveal), the design system's node-canvas demo labels, Living Path's `span.val` / labels, `#tool-label` on Membrane / Vortex, `#specEdit` on Apostate / Living Path, the sign-in card (no theme button by design). Still not checked: canvas contents, light-vs-dark export hashes.

- **Cross-browser verification before opening to test users** — every tool has only ever been exercised through this session's own Chromium-based Browser pane; real Safari/Firefox behaviour is unverified. Prioritized by which real API each tool actually depends on (checked in the code, not guessed):
  - 🔴 **Camo Turing** — WebGL2 + Three.js (Safari's WebGL2 support has historically been the most fragile of the three engines); generate a preset, confirm the canvas actually renders.
  - 🔴 **Living Path** — Web Worker-driven OTF export; generate and download a font, Worker path/CORS behaviour differs across browsers.
  - 🔴 **Camo Turing / Membrane** — `MediaRecorder` video export; Safari's MP4/WebM codec support differs meaningfully from Chrome/Firefox — record a short export on each.
  - 🟡 **Rhizome** — iframe-sandbox bridge nodes; connect two nodes, confirm the bridge round-trips a real value.
  - 🟡 **Loom / Flexible Visual System** — Kiwi.js constraint solver; generate a grid, confirm no console error.
  - 🟢 **All tools** — Manrope variable font + Google Fonts load; a quick visual pass, low real risk.
  For each: open on real Safari and Firefox, exercise the one risky action, check the console (Cmd+Opt+C on Safari, F12 on Firefox) for errors. Not something this session can execute directly — no real Safari/Firefox access from the Chromium-only Browser pane — logged here for Diego to run through himself before wider test-user access.

- **Flexible Visual System — cross-browser checklist for Diego (Safari + Firefox)** — the Browser pane is Chromium-only, so these were never run elsewhere. Open `/fvs/` and check each, console open (Cmd+Opt+C / F12): (1) **PNG export** — Export → PNG in each step; it rasterises the SVG through an `Image` (Safari is stricter about SVG-in-`<img>` with embedded `<metadata>`/`clipPath`), open the file and compare with the preview. (2) **PNG in Print mode** — set Print, 100×100 mm, 300 dpi, bleed 3: the PNG should be 1299×1299 and carry the DPI (macOS Preview → Tools → Show Inspector → 300 dpi). (3) **Plates** — bleed ≥ 8 mm, a 2-colour recipe (Figure → New figure… → "Classic · Leaf wave, two inks (4×4)"): one file per ink, black on transparent, registration marks present. (4) **Multiple downloads** — Variants with 3 rows × ×1/×2/×4, and Plates: the browser may block or ask about several downloads in a row; confirm they all arrive. (5) **Figma button** — needs the plugin, only check it does not throw. (6) `fvs/_test-regression.html` → Run should say *All N cases match* (Firefox/Safari can hash differently only if serialisation differs — worth knowing). (7) **Projects** (Nov 26, 2026 — IndexedDB): New project, edit, reload — the edit is there; Your projects → Duplicate, Save as file, Open file…, Delete; Safari's private mode has no IndexedDB (a notice says changes last until the page closes). Report anything that differs from Chrome.

---

## Session Notes

- **December 3, 2026 (FVS Element and Component, one step — "Element with Repeat", Phase 1) — in prod Dec 4 (`6dbaeb9e`).** Diego: *"analizza su come element e component in FVS possano diventare un unica cosa … semplificare il flusso"* → plan `~/.claude/plans/analizza-su-come-element-clever-willow-of-3ee90b14-6214-4345-82f1-b4187c38c17f.md` (Phase 1 UI only, data unchanged; Phase 2 one library; Phase 3 one kind of Symbol cell, after O-126 copy vs reference). Built: steps **Element · Symbol · Figure** (`setTier('component')` without Component Edit = the Element step with the Component in focus, `?step=component` too); each Element's Generated components on the Element board **to its right** (`layoutAreas`, `repPos`); the panel = the Element's sections then Grid · Rule · Axes · Colourways; one Clear board (Elements and Components), one Undo (the newer of the two histories, time-stamped); Save all on the floatbar (`#btn-save-all-components`, a notice when nothing is new); rail + Library view: one *Elements* group, a Component with its grid badge; Export follows the focus (`live.stepFocus`, `exportsComponent()` in the engine, pointer and keyboard; recipes record it); the Figure's pristine model starts with no generated list (the starter set is drawn at boot now). DS CONSULT / REVIEW / DOCUMENT done (FVS.md §2 §5 §7 §13, UI-COPY, ledger). **Open for Diego: O-120 … O-126** (fold confirmed?, the word, beside vs below, Cell edge on the Element, a moved area following its Element, the Element bar's Board group, copy vs reference). test-fvs.sh 66/66, regression 619/619, QA hashes unchanged. Not checked: Safari / Firefox; a cost page for the gallery now redrawing on Element edits. **Dec 4 — Diego's answers O-120 … O-126 built** (local): the rail / Library group *Elements and Components* (Elements first); the Components area follows its Element (`repPos {dx, dy}`) with a link line (`.nc-wire`, `drawConnectors` in `16-board.js`); a **Board** floatbar group (New element + · Save all · Undo · Clear board), New element = a Square, no New element sheet; O-126 back in Phase 3; open **O-127** (the Element step's new name) and **O-128** (an Element Save to library? Component Edit takes the Symbol's Cell fit layer?). **Later Dec 4** (local): the rail's first group without a heading; a double-click on a saved tile opens its edit as a **new Element** on the board (single view / Component Edit); the link drawn as the Figure's wires (content-typed, port dots — temporary); **the Element step is contextual** — the last press (the Element's sheet / Views, or its Components' area) picks the panel block, the floatbar groups and a state line *‹name›* / *‹name› · Generated components* (`syncStepFocus`, 12-shell.js); Generate brings the Components, scroll kept per focus. Copy A kept by Diego (*Keep it*). **Evening — the Element board's sections** (Diego, after a FigJam-inspired mockup, *Below*): each Element and its Components in one section (`.nc-frame--filled`, shared), the Components right under the Element, moving as one (`B.carry`), overlaps pushed down; the name is the tab; **Section colour** (Grey = `--mid` + six new `--section-*` tokens, Diego's pick), **Hide contents**, **Tidy up** (new `tidy` icon); the link wire gone. Local. **Night — the sections in FigJam's look** (Diego, with a FigJam screenshot): the title a pill above the frame (`.nc-frame__label--title`) with the **colour dot at its right end** (six chips: White, the default, + five very light tints `--section-lilac/yellow/mint/blue/pink`, replacing the saturated six); **corner handles** on a selected section (blue frame) make it bigger, never smaller than it holds (`e.sectionPad`); **Hide contents dropped** and the floatbar's Section group gone (Diego: *we don't need it*). Local. **Late**: made names are **organic** (`organicName(id)`, *Moss spore*, unique, stable; made library names *Stack 09:22:57* shown as organic); the title keeps its size on screen at any zoom and stands on the frame's corner (corner handles included); rename field = the pill; dark section tints raised (they were lost on the dark board); sections re-laid out when a sheet grows (overlaps on reload); zoomed out, the *Generated components* label grows to 2.5× at most (never over the Element), the title is cut at its section's width, the handles lie over the sheets. Local. **The Steps bar in the top-left corner** (Diego, FigJam's file bar): shared `.org-floatbar--start` (`left: --space-5`, popovers and a wide button's tooltip from its left edge), the pill kept (Diego: *Keep the pill*, O-130), Figure's Compose view clears it. Local. **Cell shape as one button** (Diego, as Cell fit): `#btn-cell-shape` shows the picked shape (Square by default) and opens the five as a second layer; a pick closes it. Local. **Library rail by kind** (Diego): *Elements* and *Components* apart again, a Component's grid under its thumbnail (not on it). Local. **Generated components: selection and spacing** (Diego, after a CONSULT + mockup `explorations/gallery-selection/`, chose *A + C · S1*): the selected tile an `--ink` ring 2px on screen at any zoom + a faint plate, no grey fill, `aria-pressed`; `--space-7` both ways; captions at screen size, hidden below zoom 0.5; the 3px green *saved* border dropped (Diego: *Drop it*), the ✓ circle the one saved marker.  In prod `6dbaeb9e`. **The Symbol's name as the Element's title pill** (Diego: *allinea il title del symbol a quello usato in element*): same size on screen at any zoom, over the sheet's corner, clear of the % labels. Local. **The steps renamed (O-127, Diego: *Seed elements & Roots symbols*, the Organica brand's words)**: the Steps bar's buttons *Seed elements* · *Roots symbols* · *Figure* (names only; code keys, `?step=`, the board and library words unchanged; the hints, notices and empty notes that said *on the Element / Symbol step* now say *in Seed elements* / *in Roots symbols*, Diego); **the section colour chips** drew as 4 px ink dots (the flyout's `.fvs-flyout__tool > span` won) — swatches again, a boards check that fails on the old CSS. In prod `4595c92d`.
- **December 4, 2026 (FVS pre-launch code review: safe colours and names, opened files checked, the seed library across a page change) — in prod Dec 5 (`2a13c3cc`).** Diego: *"fai un focus di /code-review on FVS … apriamo al pubblico"*. Seven findings, six fixed: **colours** — `hexKey` (engine/07-library.js) keeps only real colours (hex, `none`, `var(--x)`, rgb/hsl, a keyword; `''` stays `''`), and an opened `.fvs` is cleaned before it is stored (`cleanProjectFile` in project.js: every colour-named key cleaned, boards / library entries must be records, `__proto__` keys dropped, name capped; home.js refuses files over 50 MB) — a colour was written into `fill="…"` on an innerHTML board, an XSS path that could read the Supabase session; **names** — the Element name in the Views `aria-label` and the layer name in Layers escaped; **a typed name ending in a dotted date** (*Poster 04.12.26*) is no longer replaced by the organic name (a custom name counts as made only in the colon form `toLocaleTimeString` writes, `madeTimeName`); **`Organica.store.library`** writes `organica.library.forms.unsent` on pagehide (edited / deleted seeds, sets) and the next pull keeps them; the Social hint follows the Component focus. The seventh (an upload in flight not marked) was wrong — `pending` stays true until the upload answers; a test case proves it. Tests `test-fvs-project-file-clean.mjs` (15), `test-store-library-unsent.mjs` (10, fails 6/10 on the old store), a case in `test-store-unsent.mjs` (15), all in `test-fvs.mjs`; test-fvs.sh 66/66, regression 619/619, smoke 38/38. Not checked: a crafted `.fvs` opened by hand in the browser; Safari / Firefox.
- **December 5–6, 2026 (FVS masking tape, every level) — in prod Dec 6 (`c8aa86d9`).** Diego liked the tape of `explorations/masking-tape/` (now in the explorations menu) and asked it into FVS at every level; decided: the tape **extends Pattern**, all levels incl. the Paper, settings per Element and per layer, words O-131…O-138 (*Yes, all recommended*). Four phases, guide `docs/FVS.md` §6j: (1) the Pattern gets **Rays · Contour**, Concentric with a centre, the rows **Amplitude · Period · Phase · Irregularity · Seed · Centre x / y** (engine `03-tape.js`; every key at its default = the Pattern of before, regression 619/619), a Pattern layer's **Cut out** and **Own pattern**; (2) Paper › Pattern › **Gradient** (Linear · Radial, stops from the Palette); (3) the Symbol's **Add tape**: a **Tape** free layer cutting everything under it down to the Paper (front / back decides; a Paper copy under it keeps Multiply; PNG from the SVG); (4) Export › **Tape template** › *SVG to cut* (the lines tagged only for it, `live.tagTape`, read back into pieces by `tapeTemplatePieces`, at the Print size in mm, legend + 10 cm bar). DS CONSULT / REVIEW each phase; `scripts/test-fvs-tape.mjs` (42), test-fvs.sh 70/70, smoke 38/38. **O-139 / O-140 answered** (Diego, Dec 6: the template always at the Print size in mm, also in Screen mode; one file, a group per kind) and the tape words confirmed — no code change. Not checked: dark theme, Safari / Firefox, Plates / Social / Figure with a Tape layer, a printed template measured.

*Older entries (100+ dated notes, June 2026 onward) live in [`docs/SESSION-LOG.md`](docs/SESSION-LOG.md) — consult on-demand. Keep only the ~3 most recent notes inline here; when adding a new note, append it here and migrate the oldest to the log.*


---

*Organica · Updated August 2026*
