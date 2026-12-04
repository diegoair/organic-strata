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

- **December 1, 2026 (FVS Symbol: front / back, Apply to, Fit · Clip per selection, free layers, the Selection as icons) — in prod Dec 1 (`d8a7cedd`).** Diego's backlog points 1–3 (`docs/FVS-SYMBOL-CONTROL.md`). Morning: **front / back** per cell (`cell.z`, ⌥↑ / ⌥↓), the Element / Component panel on a **double press**, **Apply to** (this cell · the selection · every use) for an edit in context, **Fit, Anchor and Clip to cell act on the selection** (Clip per cell). Afternoon — **free layers** (§3, model B: *"il livello libero serve solo per definire quando e dove posizionarlo, scalarlo, ruotarlo … o metterlo sopra la griglia"*): **Detach** / **Back to the grid**, a free layer = a cell at the tail of `symbolCells` with `free: {x, y, w, h, from}` (fractions of the sheet), kept apart by Arrange, Suggest, a grid change, the Zones, Clear, Fit / Clip; a handle on the sheet (move ⇧ axis, size ⇧ proportion ⌥ from the centre, turn outside the corners ⇧ 15°, arrows nudge), thin `--track-accent` lines and a **cursor family** (`fvs/cursor-*.svg`); **Photo or SVG** as a free layer (floatbar, `#sel-free-photo`: Replace, Look, Algorithm, Dot size, Contrast). Evening — **the Selection as icons** (Diego's six notes): title *Selection* without the count, a ghost icon head (Lock · Detach · Back to the grid · Save · Save as asset · Clear · Delete), Cells on top, Rotation · Flip · order on one line, Scale by its icon; Rule, Look and the Paper-under hint out; new shared icons + `trash` / `mirror` / `mirror-vertical` redrawn suite-wide after a 14 px legibility pass; the picked seg keeps the ink fill (the DS consult's pick). Late: Component Edit's order buttons take the new icons; **Cursors become a standing rule** (DESIGN-SYSTEM.md *Cursors*, `check.py` "cursors"). Night: the cursor turn falls back to `grab` (Diego), O-112 / O-113 open; **the home's compact site menu** (Diego: the links vanished below 900 px with nothing in their place) — `shared/header.js` `mountLinksMenu`: a header with `.org-header__links` gets the shared hamburger left of the logo ≤ 900 px opening the same links (`.org-header__menu`, the account menu's dropdown), never the mega menu; `scripts/test-header-links-menu.mjs` (13). **The home mobile first** (Diego: *"rivedi prima la home con breakpoint mobile first e rendila responsiva (solo la home)"*): its `<style>` rewritten from a phone base, steps at 601 / 821 / 901 (one past the header's), no mobile gate on the home (the tools keep theirs), pattern dots off ≤ 600; breakpoint scale written in DESIGN-SYSTEM.md; open O-114 (a desktop note on phones), O-115 (hero swipe). **Dec 2 — the Symbol's Palette by slot** (Diego: *"portare in symbol il colore palette come abbiamo in element … sia cambio a tutta la figura"* → the whole Symbol, by slot, in context later): Palette › **Keep own colours** (Symbol step only) off = every saved Element / Component takes the Symbol's inks by slot (ink n → ink n) and its Paper, shading following; stored as `colorRule.contents: 'slot'`, absent = byte-identical; `scripts/test-fvs-symbol-palette-slot.mjs` (16). **Dec 2 — colours in context (O-117)** (Diego's three stories: change an Element's / Component's colour, Gradient, Shadow in the Symbol; this cell or all; a group of cells): a **Palette** section (`#cell-palette`, a second `paletteKit.strip`, count fixed) in every in-context session; the colours go where the shape goes (Diego: *in libreria, come la forma* — Element on Done `‹name› ′`, Element cells their copies, a Component `‹name› ′` for the Apply to cells); **a mixed selection** = one strip by slot (`rt.symbolRecolour`); `cell.colorsSet` wins over Colour by and Keep own colours. Local commit `d3d9f308`; `scripts/test-fvs-symbol-cell-colour.mjs` (24), suite 64/64. Not checked by hand: the Component strip, Plates of a recoloured Symbol; the Symbol has no Undo for these edits. Open O-116 (Colour by's *Element's colours* beside it), O-117 (the palette in context), O-118 (the default). **Dec 2 — in prod `01421857`** (+ the column as the Element step's, `colorsSet` only on a real change, Colour by / Paper hidden in context — Diego). **Dec 2 — Overlap & blend per selection** (Diego: nothing selected = the whole Symbol, cells selected = only those): `cell.overlap` / `cell.blend`, absent = the Symbol's; Shared cells / Drawn by stay the Symbol's; `scripts/test-fvs-symbol-overlap-selection.mjs` (17); local. **Dec 2 — a new content takes the Symbol's colours** (Diego: *fai 1, 2 e 3 col doppio clic*): new Symbols start with Keep own colours off (`work.slotDefault`, O-118 amended), *Use its own colours* in context keeps a content's own (FVS-SYMBOL-CONTROL §6); a dropped content drops `colorsSet`; local. Later Dec 2: the outside (cast) Shadow starts under the shape (no paper dots at the contact, `shared/shading.js` castPlates); by slot a transparent Component Paper stays transparent; **a new Element starts with a transparent Paper** (`NEW_PALETTE`, Diego); a new Project's first Element too (`e5576dd7`); **Dec 2 evening — in prod `e5576dd7`** (10 commits: Overlap & blend per selection → transparent Paper; suite 65/65, smoke 38/38); **Undo of the colours in context** (Diego): ⌘Z / the Symbol's Undo takes a colour change back while the session lasts (FVS-SYMBOL-CONTROL §4), local; four headless tests exited 0 on failure (`P.close()` exits) — fixed. Tests `test-fvs-symbol-free.mjs` (44), test-fvs.sh 62/62, smoke 38/38. Not checked: real-mouse turn / size, a photo layer by hand, Dither plates, Safari cursors.
- **December 3, 2026 (FVS New project kept when signed in; the poppy) — in prod Dec 3 (`dfee80ca`, with `3e523d49`).** Diego asked for one figure from a poster of geometric animals / plants: the **poppy** (four Drop petals turned round a centre, a dark stippled heart), recipe `explorations/poppy/recipe.json` (local; the Shadow and Colour by are set on the board, the recipe format has no shading). Rebuilding it live exposed a bug: signed in, **New project** wrote the Project index and navigated at once; the upload (queued 700 ms) died with the page and the next page's `pull()` replaced the cache with the account's copy, so `?project=<new>` was missing and FVS fell back to the last Project. Fix in `shared/store.js`: `flushNow(ms)` (uploads now, resolves when the account holds it; `goToProject` awaits it, max 3 s) + a pagehide **`.unsent` marker** for any remote store (the rows still waiting and their base): the next page's pull keeps those rows (the account still wins a row it changed too; another user's marker is ignored) and uploads them. Test `scripts/test-store-unsent.mjs` (12; the core case fails on the old store); test-fvs.sh 66/66, smoke 38/38. Checked live: New project → *Project 2*, the poppy built in it, Symbol **Poppy** saved, Project renamed **Poppy**, all kept after reload. Seen on the way: right after a deploy a browser can run the old `/shared/` and `/fvs/js/` scripts once (`max-age=300, stale-while-revalidate=86400`) — versioned script URLs would close it; Diego's call, nothing changed. Not checked: Safari / Firefox.
- **December 3, 2026 (FVS Element and Component, one step — "Element with Repeat", Phase 1) — local commit, not pushed.** Diego: *"analizza su come element e component in FVS possano diventare un unica cosa … semplificare il flusso"* → plan `~/.claude/plans/analizza-su-come-element-clever-willow-of-3ee90b14-6214-4345-82f1-b4187c38c17f.md` (Phase 1 UI only, data unchanged; Phase 2 one library; Phase 3 one kind of Symbol cell, after O-126 copy vs reference). Built: steps **Element · Symbol · Figure** (`setTier('component')` without Component Edit = the Element step with the Component in focus, `?step=component` too); each Element's Generated components on the Element board **to its right** (`layoutAreas`, `repPos`); the panel = the Element's sections then Grid · Rule · Axes · Colourways; one Clear board (Elements and Components), one Undo (the newer of the two histories, time-stamped); Save all on the floatbar (`#btn-save-all-components`, a notice when nothing is new); rail + Library view: one *Elements* group, a Component with its grid badge; Export follows the focus (`live.stepFocus`, `exportsComponent()` in the engine, pointer and keyboard; recipes record it); the Figure's pristine model starts with no generated list (the starter set is drawn at boot now). DS CONSULT / REVIEW / DOCUMENT done (FVS.md §2 §5 §7 §13, UI-COPY, ledger). **Open for Diego: O-120 … O-126** (fold confirmed?, the word, beside vs below, Cell edge on the Element, a moved area following its Element, the Element bar's Board group, copy vs reference). test-fvs.sh 66/66, regression 619/619, QA hashes unchanged. Not checked: Safari / Firefox; a cost page for the gallery now redrawing on Element edits. **Dec 4 — Diego's answers O-120 … O-126 built** (local): the rail / Library group *Elements and Components* (Elements first); the Components area follows its Element (`repPos {dx, dy}`) with a link line (`.nc-wire`, `drawConnectors` in `16-board.js`); a **Board** floatbar group (New element + · Save all · Undo · Clear board), New element = a Square, no New element sheet; O-126 back in Phase 3; open **O-127** (the Element step's new name) and **O-128** (an Element Save to library? Component Edit takes the Symbol's Cell fit layer?). **Later Dec 4** (local): the rail's first group without a heading; a double-click on a saved tile opens its edit as a **new Element** on the board (single view / Component Edit); the link drawn as the Figure's wires (content-typed, port dots — temporary); **the Element step is contextual** — the last press (the Element's sheet / Views, or its Components' area) picks the panel block, the floatbar groups and a state line *‹name›* / *‹name› · Generated components* (`syncStepFocus`, 12-shell.js); Generate brings the Components, scroll kept per focus. Copy A kept by Diego (*Keep it*). **Evening — the Element board's sections** (Diego, after a FigJam-inspired mockup, *Below*): each Element and its Components in one section (`.nc-frame--filled`, shared), the Components right under the Element, moving as one (`B.carry`), overlaps pushed down; the name is the tab; **Section colour** (Grey = `--mid` + six new `--section-*` tokens, Diego's pick), **Hide contents**, **Tidy up** (new `tidy` icon); the link wire gone. Local. **Night — the sections in FigJam's look** (Diego, with a FigJam screenshot): the title a pill above the frame (`.nc-frame__label--title`) with the **colour dot at its right end** (six chips: White, the default, + five very light tints `--section-lilac/yellow/mint/blue/pink`, replacing the saturated six); **corner handles** on a selected section (blue frame) make it bigger, never smaller than it holds (`e.sectionPad`); **Hide contents dropped** and the floatbar's Section group gone (Diego: *we don't need it*). Local.

*Older entries (100+ dated notes, June 2026 onward) live in [`docs/SESSION-LOG.md`](docs/SESSION-LOG.md) — consult on-demand. Keep only the ~3 most recent notes inline here; when adding a new note, append it here and migrate the oldest to the log.*


---

*Organica · Updated August 2026*
