# Organica — Shared Components & the centralization pattern

> Organica
> The contract + playbook for the `Organica.*` JS/CSS component system.
> (Sibling doc: `SHARED-LIBRARY.md`, which covers only the Genesis `organic-*` forms.)

---

## 1. The centralization pattern (reusable — apply it to any scattered concern)

When the same behaviour has been hand-rolled in N tools and started to drift, fold it
into one shared module. The Palette component (§2) is the worked example; the same
eight steps apply to every entry in the backlog (§3).

1. **Inventory** — Explore agents, not guesswork. Find every copy, the divergence
   (params, side effects, CSS sizes), the consumers, and where the CSS lives.
2. **Canonical home** — reuse an existing `shared/<name>.js` if the concern fits its
   identity; otherwise a new `shared/<name>.js`. If the concern ships UI, pair a
   `shared/<name>.css` — **unless** the CSS is already universal in
   `panel.css` (like `.color-*`), which stays there.
3. **One entry point** — if the concern has two shapes of the same idea (single vs list;
   attach-to-existing-markup vs generate-markup), write **one polymorphic function** that
   branches on argument type and returns **one unified object shape**. Do not ship two
   functions.
4. **Back-compat aliases** — keep the old names as thin delegates so the consolidation
   commit changes zero call sites. (Removal is a later pass — step 8.)
5. **Repoint + delete** — change the `<script>`/`<link>` includes, delete the local
   copies, express per-tool variance with **CSS custom props** (`--rmx-cell-w` etc.),
   never a fork.
6. **Docs** — `UI-SHELL.md` §2 (load order) + §7 (what still drifts), `design-system/`
   (a live demo section + TOC entry), `CLAUDE.md` (Repo Structure line + dated session
   note), and this file's adoption table.
7. **Verify zero observable diff** — open every consumer on the no-store dev server,
   exercise the one risky action, console clean, computed styles match a `git stash`
   baseline. No automated tests exist; this pass is the test.
8. **Phase 2** (separate session) — migrate every call site off the aliases to the new
   namespace, then **delete the aliases**; migrate any hold-outs that need a
   behaviour/visual sign-off.

### Rules that fell out of doing it

- Aliases are temporary scaffolding — track their removal, don't let them ossify.
- A module that ships CSS is a **pair** (`.js` + `.css`), loaded together.
- `attach mode` wires pre-existing markup by id convention; `generate mode` builds DOM
  into a container. One function can do both — branch on `typeof target`.
- Preserve legacy callback signatures in the alias layer (e.g. `onChange(hex, rgb255)`),
  not in the new core.
- TDZ bites: a component whose `onChange` calls a tool fn (`scheduleRender`) that reads a
  module-scope `let` must be **constructed in the tool's INIT block**, after those `let`s
  initialize — not inline where the old hand-rolled function used to sit.

---

## 2. Palette component — `shared/palette.js` (+ `palette.css`)

One polymorphic entry point for every colour control:

```js
// ATTACH — target is a string prefix. Wires #cp-/#hex-/#sw-/#btn-random-<prefix>
//   inside a labelled .color-row (CSS in panel.css — universally linked).
const ink = Organica.palette.swatch('ink', { initial: '#1c1c1c', onChange: repaint });
//   onChange(hex, rgb255) — the legacy 2-arg signature.

// GENERATE — target is an HTMLElement. Builds .rmx-color chips into it.
//   Needs palette.css + icons.js (loaded before palette.js). opts.max > 1 ⇒ RMX strip
//   with plus / close icons from the registry (no typed glyphs since Oct 3, 2026).
const rmx = Organica.palette.swatch(wrapEl, {
  colors: state.colors, min: 2, max: 8,
  onChange: (colors, index, action) => { state.colors = colors; },   // action: edit|add|remove|set
});

Organica.palette.colorAt(score, { mode, submode, ink, paper, colors, rnd });  // score → colour
Organica.palette.mix(hexA, hexB, t);
```

Both shapes return the **same** object: `{ get, set, getColors, setColors(arr, {notify}),
setActive(i), rebuild }`. Attach mode's chip-only methods are no-ops. Serialization stays
the tool's job (`getColors()[0]` for `ink`/`paper`, `getColors()` for `colors[]`).

**Load:** after `core.js`. Link `palette.css` only in generate-mode
tools. **CSS custom props:** `--rmx-cell-w/h`, `--rmx-cell-radius`, `--rmx-cell-border`,
`--rmx-palette-mb`, `--icon-btn-w/h`. Set the `--rmx-cell-*` props **on the strip** (its id or
`.rmx-palette`): the chips and the add / library buttons (`.rmx-add`) all read them — TuneSutra
sets the first four on `#rmx-palette, #grad-stops` for its 30×26 rounded cell and has no local
`.rmx-*` rule since Oct 4, 2026; Spore/Pollen set `--rmx-palette-mb: 0`.

**Accessibility (Oct 4, 2026):** in attach mode the swatch button is the keyboard control — the
native input gets `tabindex=-1` + `aria-hidden` when a swatch exists (one tab stop per colour), and
the swatch / hex are named "‹Label› colour" / "‹Label› hex" from the row's `.color-name` unless
the tool named them. Call `palette.swatch` **before** `Organica.autoLabelPanel` (true in every tool
today): the other way round, autoLabel gives both the bare row label first. The library menu takes
part in "one dropdown open at a time" (`organica:dropdown-open`) and has arrow / Home / End keys.
A colour row inside an `Organica.popover` would close that popover when the library menu opens (the
menu lives in `<body>`) — teach the popover about child menus the first time that is needed.

### A gradient and a texture on a colour — `opts.gradient`, `opts.pattern` (Oct 3 / Dec 6, 2026)

Attach mode only, opt-in, both built by one toggle helper: `Organica.palette.swatch('paper',
{ …, gradient: { panel, on, onToggle(on), label, title, disabledTitle }, pattern: { panel, on,
onToggle(on), label, title } })`. Each adds an icon button to the colour row
(`org-btn org-btn--sm org-btn--icon pal-gradient-btn` / `pal-pattern-btn`, icons `gradient` /
`pattern`, `aria-pressed` — pressed is the shared ink fill; `aria-label` = `label` || "Gradient" /
"Pattern"; `title` = `title` || *Gradient — the colour fades into others* / *Pattern — a texture
over this colour*), moves its `panel` (the tool's own controls, a block carrying `hidden`) under
the row and shows / hides it. **Order** (Dec 6, 2026, O-141): the buttons go right after
*Pick from a palette* (or the hex field when there is no library button) — swatch · Pick from a
palette · **Gradient** · **Pattern** · then the tool's own buttons already on the row (FVS:
Transparent); the panels sit under the row in the same order, Gradient first. The returned object
gains `setGradient(on)` / `setPattern(on)` (set the state without calling `onToggle`, for loading a
saved one) and `setGradientDisabled(off)`: `aria-disabled="true"`, its panel hidden, the
pressed state **kept**, the title swapped for `disabledTitle` while off (FVS: Transparent paper,
O-146). The component owns the toggles and the placement only; the tool owns the controls and
draws. Tools that pass neither are unchanged. One consumer: FVS's **Paper** (Paper = colour +
gradient + pattern; its gradient controls are `Organica.shadeEditor` with
`parts: ['gradient'], section: false, flat: false`, `docs/DESIGN-SYSTEM.md` §5h).

### The palette library (Oct 1, 2026)

Every swatch — attach or generate — gets a small **Pick from a palette** button
(`opts.library: false` leaves it out). It opens one shared menu,
`Organica.palette.pick(trigger, { onPick(hex), onPickAll(hexes)?, max?, extra? })`,
listing `Organica.palette.library()`:

- the palettes saved in **TuneSutra** — read from `Organica.store('tunesutra')`,
  the way FVS and Trellis read Loom's store (no second copy to keep in sync);
- the built-in sets: three three-colour combinations Diego chose from TuneSutra's
  violet collection (*Violet 06*, *Stimulating*, *Violet 07* — mirrored from
  `tunesutra/collections.js`, change both together), then Riso's 21 standard
  inks (screen approximations).

A single row takes one colour. A chip strip adds the clicked colour (or replaces
the last chip when full), and loads a whole palette when its name is clicked
(offered only when the palette fits `max`). `opts.palettes: () => [...]` on a
strip lists a tool's own unsaved palettes first. The menu CSS (`.pal-chips`,
`.pal-link`) is in `panel.css`, because single-swatch tools do not link
`palette.css`. Generate-mode `onChange` now passes a 4th argument on `'remove'`:
the index that was removed.

Not yet on the component: FVS's variant rows / cell colour, Colornet's channel
cards, Camo Turing's layer cards — bare `<input type=color>` inside dynamic
cards.

### Colour maths — `shared/color.js` (`Organica.color`)

Load after `core.js`, before `palette.js`. Pure functions, no CSS:
OKLab / OKLCH ↔ hex with chroma-reduction gamut mapping, `mix` (perceptual),
`contrast` / `luminance` (WCAG), `deltaE`, `scale(hex)` (10 steps at fixed
perceived lightness), and HSB / HSL (moved from TuneSutra; Membrane delegates
too). `palette.mix(a, b, t, 'oklab')` and `palette.colorAt(…, { space: 'oklab' })`
opt in to the perceptual blend; the default stays gamma-sRGB so existing exports
do not change. Tests: `node scripts/test-color.mjs`. Consumers today: TuneSutra,
Membrane.

### Adoption table

| Tool | `palette.js` | `palette.css` | swatch attach (single) | swatch generate (RMX) | `colorAt` |
|---|:--:|:--:|:--:|:--:|:--:|
| komorebi | ✅ | — | ✅ `sun/sky/ground/shadow` | — | — |
| warping | ✅ | — | ✅ `ink/paper` | — | — |
| radial | ✅ | — | ✅ `ink/paper` | — | — |
| camo-turing | ✅ | ✅ | ✅ `ink/paper` (+ THREE.Color uniform in onChange) | ✅ | — (GLSL + JS export copy — Phase 3) |
| blob-boundary | ✅ | — | ✅ `bg/mask/dot` | — | — |
| halide | ✅ | — | ✅ `ink/paper/bgfill` | — | — |
| spore | ✅ | ✅ | ✅ `mark/bg` | ✅ | ✅ |
| pollen | ✅ | ✅ | ✅ `ink/bg` | ✅ | ✅ |
| membrane | ✅ | ✅ | ✅ `ink/bg` | ✅ | — (`js/color.js rmxColorAt` — Phase 3) |
| vortex | ✅ | ✅ | ✅ `bg` (shared `.color-*`, no local overrides) | ✅ | n/a (index cycle) |
| livingpath | ✅ | — | ✅ `ink`,`bg` | — | — |
| fvs | ✅ | ✅ | ✅ `paper` | ✅ (min 1) | n/a (index cycle) |
| tunesutra | ✅ | ✅ | — (bespoke RGB/HSB role editor) | ✅ (min 3 / max 7, `(colors,index,kind)` onChange, `setActive` for the active chip) | n/a |
| colornet | ✅ | — | ✅ `bg` | — (channel list is `.org-layer-card` + its own inner controls) | ✅ |
| pulsar | ✅ | — | ✅ `ink/paper` | — | — |
| design-system | — | ✅ (demo) | — | — | — |
| genesis, loom, mycel, rhizome, hub | — | — | no colour UI | — | — |

The back-compat aliases (`Organica.createColorSwatch` / `createPaletteChips` /
`Organica.Palette.colorAt`) were **removed 2026-08-30** once every call site migrated.

---

## 2b. FVS field — `shared/fvs-field.js` (+ `fvs-field.css`)

A decorative full-screen field made with the Flexible Visual System, under a
page. A shared component by the owner's decision (Oct 2, 2026). Two consumers:
`/404.html` (the numerals "404") and `/sign-in/` (circles spelling WELCOME TO
ORGANICA among triangles). Decisions: `docs/DESIGN-DECISIONS.md` §2.

```js
var field = Organica.fvsField.mount(host, {
  motion: 'arrival' | 'rules',   // Organica.fvsField.MOTIONS
  numerals: true,                // the "404" mask (16 × 8 cells)
  text: 'WELCOME TO\nORGANICA',  // or: words, 3 × 5 cell alphabet A–Z 0–9 (fvsField.textMask)
  elements: { cell: 'triangle', mark: 'circle' },   // truchet | arc | triangle | circle; default = the motion's own
  hold: false,                   // default true (404): the words' cells never arrive / obey
  band: el,                      // with numerals / text: the box the mask fills (.org-fvs-field__band)
  centre: el,                    // with neither: the element the grid centres on
  above: headerEl, below: footerEl,   // no cell above / below these
  palette: Organica.fvsField.palettes()[i],   // { name, paper, inks[], mark, dark }; omit → currentColor
});
field.stop();                    // stops timers + observer, empties the host
var n = Organica.fvsField.visit('organica.<page>.visit');   // per-browser visit count → alternate motion / palette
```

- **Standalone** (Oct 2, 2026, "dobbiamo renderla più leggera"): no other
  script is needed — the 404 loads this file alone (38 KB of script on the
  page, the module 21 KB, instead of ~250 KB). What it would take from the rest
  of the system is baked in and public: `Organica.fvsField.ELEMENTS` (four
  paths: truchet = `Organica.shapes.arcTruchetGeometry(3, 0.5).d`, arc =
  `arcGeometry(42).d`, triangle = `triangleGeometry(100,100,0)`, circle =
  `circleGeometry(90)`), `.BUILTIN` (the library's three built-in combinations,
  already through `.resolve()`), and a local copy of core's `mulberry32`.
- **Kept honest by a test**: `node scripts/test-fvs-field.mjs` (run by
  `scripts/check.py`, "fvs-field baked data") fails when `ELEMENTS` / `BUILTIN`
  drift from what `shapes.js` / `palette.js` / `color.js` produce; `--print`
  prints the `BUILTIN` literal to paste. The built-in combinations now live in
  three places — `tunesutra/collections.js` ↔ `palette.js` `COMBINATIONS`
  (by hand) ↔ `fvs-field.js` `BUILTIN` (test-enforced).
- **Load order trap**: standalone, but on a page that also loads `core.js`
  (the sign-in, the design system) it must come **after** core — core's last
  line reassigns the `Organica` namespace and would drop `fvsField`.
- **Big grids**: past 800 cells only a share (800/n) forms through the filter
  in Arrival, the rest fade in (`.org-fvs-field__own`); blur / ripple scale
  down under 47px cells. Sign-in: 1,683 cells, ~4 s, ~41 fps avg (Chromium,
  1440×900).
- **Optional**: with `color.js` + `palette.js` loaded (after `core.js`),
  `palettes()` reads the live library — saved TuneSutra palettes too — and
  `.resolve(entry)` works on any library entry. Without them `palettes()`
  returns `BUILTIN`.
- **On a page without `core.js`** the mega menu is `header.js`'s no-core
  fallback (no Escape to close) — as on privacy and terms.
- **Paired CSS** `fvs-field.css`: `.org-fvs-field`, `__band` (component-local
  `--fvs-field-band-h`), `__svg`, `__cell`, and the Page variant
  `.org-page--field` (footer as a bar outside the column; no pattern switcher or
  theme button in the header). Sheet order: after `auth-card`, before `panel`.
- **Behaviour**: inline SVG, own timers only, pauses while the tab is hidden,
  rebuilds on host resize, `prefers-reduced-motion` = the settled picture.
- **Colour rule, motions, markup**: `/design-system/#fvs-field` (live demo).
- **Known duplication**: the arrival lives twice — `fvs/js/08-symbol-grid.js`
  `runSymbolArrival` and this module (queued in the ledger §4).

---

## 2c. Shapes — `shared/shapes.js` (`Organica.shapes`): cell shapes (Oct 6, 2026)

Pure geometry, no DOM, every path in the Element's 0–100 box. Consumers: FVS
(first), Trellis, `fvs-field.js` (baked). Added for FVS **Cell shape**
(`docs/FVS.md` §3a):

```js
Organica.shapes.CELL_SHAPES = {
  square:   { step: 90,  flips: ['h','v'], R: 50·√2,  poly: [[0,0],[100,0],[100,100],[0,100]] },   // today's box
  circle:   { step: 90,  flips: ['h','v'], R: 50,     poly: /* 64-gon */ },
  triangle: { step: 120, flips: ['h'],     R: 100/√3, poly: /* equilateral, side 100, apex up */ },
  hexagon:  { step: 60,  flips: ['h','v'], R: 50,     poly: /* flat-top, circumradius 50 */ },
};
Organica.shapes.triangleArcGeometry(thicknessPct)   // → {d, normTx:0, normTy:0, normScale:1}
Organica.shapes.hexTruchetGeometry(count, ratio)    // → same shape of result
```

- **Every outline is centred on (50,50)** so a turn about the box centre maps
  it onto itself — the triangle by its *centroid*, so it pokes above y 0.
  `step` = the turn that maps it onto itself; `flips` = the mirrors that do;
  `R` = circumradius, what a matching cell is scaled by (Symbol *Match cell*).
- **`triangleArcGeometry`** — the Arc on a triangle cell: a 60° annular slice
  pivoted on the bottom-left corner, radius half a side, ending on two edge
  midpoints, so six cells turned onto one corner close a circle. 100 = solid.
- **`hexTruchetGeometry`** — the Arc truchet on a hexagon cell: `count`
  concentric bands around three alternate corners, centred on the edge
  midpoints (radius 25), spread over `ratio` of the room; they cross every
  edge symmetrically, so they run on into any neighbour.
- Square output is byte-identical to before (FVS regression 396/396). Saved
  data names a cell shape only when it is not square.

---

## 2d. Node board — `shared/node-canvas.js` (`Organica.nodeCanvas`) + `node-canvas.css` (Oct 2026)

A node graph: one model object is the truth; outputs, order and states are derived. Extracted
from Rhizome (`rhizome/js/graph-model.js`, `execution-engine.js`, `history.js`) at its second
consumer, the FVS Figure graph (`docs/FVS.md` §12), and fixed on the way. Classic script (no
`export`): ES-module tools read the global. Load **after `core.js`** (it calls
`Organica.createZoomPan`); the sheet **after `shell.css`** (or the tool's own skeleton). Live
reference: `/design-system/#node-canvas` (both themes, self-checked); port colours `#color`.
Consumers: FVS Figure graph (first), **Rhizome** (second, Oct 7, 2026 — its own canvas, model,
engine and history were replaced; Rhizome’s port types map onto the `--port-*` types, below).
Since Oct 11, 2026 FVS's Element, Component and Symbol step boards use the stage, board, section
label, marquee and `chordShim` without the model (see *A board without nodes* below).

**Model** — plain data, saved as is (`MODEL_VERSION` 2).

```js
const NC = Organica.nodeCanvas;
const model = NC.createModel(saved);   // { version, nodes:[], edges:[], frames:[] }
// node  { id, type, x, y, params, name?, w?, h?, collapsed? }
// edge  { id, from:{node, port}, to:{node, port} }
// frame { id, name, x, y, w, h }      — a Section; stored and undone with the model, not drawn yet
NC.addNode(model, { type, x, y, params, name })   // → node (id from NC.nextId('n'))
NC.removeNode(model, id)        // the node and ONLY its own wires — connected nodes keep their settings
NC.addEdge(model, from, to, multi)  // a single input keeps one wire (a new one replaces it); multi refuses a duplicate
NC.removeEdge(model, id) · NC.findNode · NC.edgesInto · NC.edgesOutOf
NC.topoSort(model)              // Kahn; throws a CycleError ("That connection would make a loop" — no stop, UI-COPY) — never hangs
NC.wouldCycle(model, from, to)
NC.repairModel(model, registry)  // → { model, dropped: { nodes, edges } } — a copy safe to run
```

`repairModel` is for a model from storage or a file (Oct 7, 2026): it drops nodes of an unknown
type, wires to a missing node or port, and wires that would close a loop (`topoSort` would throw on
every run and lock the tab). The host says what was dropped — FVS: an error notice *Part of this
graph could not be opened: ‹n› nodes and ‹m› connections left out* (`fvs/js/17-figure-graph.js`
`safeModel`), on load and on Open file; Rhizome the same since Oct 8, 2026 (`rhizome/js/main.js`
`migrateModel`, connections only for now — ledger §4).

**Registry** — node types and their typed ports.

```js
const registry = NC.createRegistry(types, { adapters: { 'grid->svg': fn } });
// type: { meta: { id, label, category, inputs, outputs, params }, compute(inputs, params, ctx) → { <outPort>: value } }
// port: { name, type, label?, required?, multi?, chain?, accepts? }   — inputs/outputs may be a function of the node (variable ports)
registry.get(id) · has · list() · byCategory() · inputsOf(node) · outputsOf(node) · defaults(id) · canAdapt(a, b) · adapt(a, b, v)
NC.canConnect(model, registry, from, to)   // → { ok, multi, inType, outType } or { ok:false, reason } — reason is notice copy, one clause, no stop:
                                            //   That node is gone · That port is gone · ‹Port› can’t connect to ‹Port› · That connection would make a loop
```

A port's `type` is one of the seven `--port-*` types (`canvas · grid · palette · content · rule ·
composition · figure`, ledger O-34) — the CSS colours the dot and the wire from it. A tool with
other type names maps them onto these (Rhizome: SVG → content, Image → figure, Grid → grid,
Color → palette, Number → rule, Points → composition) with **three rules per type**: the dot
(`.nc-port__dot[data-type="x"] { --port-c }`), the wire (`.nc-wire--x { --wire-c }`) and the card
ink (`[data-ink="x"] { --node-ink }` — **attribute-only** since Oct 8, 2026, so the same rule inks a card
or any other element) — Rhizome's are in `rhizome/index.html`. `mount()`
writes `data-ink` on each card = the type of its first output port (no output, as Export: its first
input); the head is solid in it (ledger §2, Oct 8, 2026), no ink = `--border-strong`. `multi: true` = a list port (many wires,
a square dot). `chain: true` (Oct 9, 2026, FVS Rules) = a single input that is the end of a chain: a new wire into it
when it is taken **slots in** — the source that was there moves to the new node's own free `chain` input (same type, if
`canConnect` allows), so the chain grows instead of losing its earlier steps (`mount()` → `tryConnect`). Without a free
chain input on the new node the old wire is replaced, as on any single input. Only `mount()` does this; `NC.addEdge` on a
model does not.

**Engine** — `NC.createEngine({ registry, isActive?(node), onState?(id, entry) })` →
`{ run(model) → Promise<{entries}>, touch(id), get(id), forget(id), entries, isRunning() }`.
Recomputes only what changed (a node's key = its revision, bumped by `touch`, + the output
versions of the nodes feeding it — counters, never a stringified SVG) and only what is needed
(`isActive` picks the outputs; their ancestors run with them; the rest goes `stale`). Every node
has an explicit state: `ok · error · waiting` (a required input is missing — *Connect a ‹port›
input*) `· upstream` (a node it reads failed — *Waiting for ‹node› — fix it first*) `· stale`.
Runs are serialised: a `run()` during a run schedules one more, with the latest model.
A node that goes off screen becomes `stale` and remembers its last state in `was`; when it comes
back with the same key (inputs and revision unchanged) and `was` is `ok` or `error`, it gets that
state back with the **same value and version** — no recompute, and nothing downstream re-runs
(Oct 7, 2026; before, every variation of a Figure was recomputed on scroll-in).

**History** — `NC.createHistory(max = 100)` → `{ push(model, meta), undo(), redo(), canUndo(),
canRedo(), clear() }`; snapshots at checkpoints (add / remove, connect, drag end, commit);
`meta` (the selection) comes back with the model.

**View** — `NC.mount(opts)` → `ctl`. It fills `opts.stage` with the board (cards, an SVG wire
layer, the marquee, a polite live region), wires `Organica.createZoomPan` with `infinite: true`,
`dblclickReset: false`, `panAlways: true`, min 0.1, max 4, and runs a default engine whose
`isActive` = the card is on screen (an `IntersectionObserver`, 25% margin) unless you pass one.

| Option | |
|---|---|
| `stage` | the element to fill (`position: relative`); it gets `.nc-stage`, `role="application"`, `aria-roledescription="node graph"` |
| `registry`, `model` | as above; the controller keeps the model — read `ctl.model` |
| `isActive()` | shortcuts and wheel only while true (e.g. the Figure step is on screen) |
| `renderBody(node, entry, el, ctl)` | fill the card body (preview, summary) after every run |
| `cardClass(node)` | extra class(es) on the card — size variants `nc-node--compact` / `nc-node--wide` |
| `nodeLabel(node)` | the card title (default `node.name` or the type's label) |
| `wireClass(edge, model)` | extra class(es) on a wire — FVS: `nc-wire--faint` for foundation wires (from Canvas / Grid / Palette) |
| `wireLabel(edge, model)` → text | a short label drawn at the wire’s midpoint (`.nc-wire__label`, an SVG `<text>`; `''` = none). FVS: **×‹n›** on a Set’s wire, the number of items (Oct 8, 2026). Keep it to a few characters — it sits on the curve |
| `protect(node, model)` | `null`, or the reason this node can't be deleted (Delete keeps it and says why in an `Organica.notice`) |
| `onSelect(ids)` | the selection changed — fill the panel |
| `onChange(model, reason)` | anything changed (structure, positions, params) — save / mark dirty |
| `onSearch(point, from, client)` | `/` or right-click on the board: open the node search (`point` in board units) |
| `onWireDrop(from, point, client)` | a wire released on the empty board: open the search there, filtered by `from` |
| `onPortDblClick(node, port, dir)` | a port double-clicked, **or Enter / Space on a focused port**: spawn the node it wants, wired. With this option the port dots are in the tab order (`tabindex="0"`, after their card); without it they stay `-1` (Rhizome) |
| `onNodeDblClick(node, e)` | a card double-clicked outside its ports, **or Enter on a focused card** (no modifier) — the keyboard path to the same action (FVS: a Figure opens in Compose) |
| `onBoardDblClick(point, client)` | the empty board double-clicked (FVS: the node search) |
| `nameCopy(node, model)` → name | the name a duplicated / pasted node gets (FVS: the next *Canvas ‹n›*) |
| `fitInset` | `{ left, bottom }` px of the stage covered by chrome (the left dock, the floatbar) — Fit keeps clear of it |
| `keepActive(node)` → bool | used by the default engine only: compute this node even when its card is off screen, because the host shows its output elsewhere (FVS: the Figure open in Compose, whose output fills the Compose sheet while the graph is hidden). Ignored when you pass your own `engine` — give it an `isActive` that does the same |
| `keyScope(target)` → bool | focus on this element still counts as the board for its keyboard shortcuts (FVS: the floatbar’s Figure actions, the inspector, the node bar — fields excluded by the host) |
| `announce(text)` | replace the default live region |
| `engine`, `history` | your own instances (default: made here) |

A card is **rebuilt when its port list changes** (`portSig` = every input / output’s name, type,
`multi` and label): a node whose `meta.inputs` is a function of its params (Rhizome’s Merge,
*Inputs* 1–6) gets a fresh card in the old one’s place, so the port dots always match the ports.

Controller: `model, engine, history, zoomPan, select(ids), selection(), add(type, at, params),
connect(from, to), remove(ids), duplicate(ids), setModel(model, meta)` (clears history),
`refresh(), run(), touch(id)` (params changed → recompute it and what follows), `commit(reason)`
(push a history checkpoint), `undo(), redo(), fitAll(), fitSelection(), fitTo(ids),
toBoard(clientX, clientY), cardOf(id), paint(id), remeasure(id), destroy()`.

Keys while `isActive()` and focus is not in a field: wheel zoom · Space-drag / middle-drag pan ·
drag on the board = marquee (Shift / ⌘ adds) · Delete / Backspace · ⌘/Ctrl Z, ⇧Z or Y, A, C, V,
D · arrows nudge 8 (Shift 32) · Esc · `/` search · **Shift+1** Fit all · **Shift+2** Fit selection
(ledger O-33; ⌘/Ctrl +−0 stay the browser's). Port dots have a `--hit-min` hit area at any zoom;
**Enter** on a focused card = its double-click (`onNodeDblClick`); with `onPortDblClick`, Tab reaches
each port after its card (*‹Label› input — connect* / *‹Label› output — connect*) and **Enter / Space**
on it = its double-click (Oct 8, 2026). Below **50%** zoom
(`.nc-stage--far`) a card becomes a **chip**: ports, status line and type overline hide, the
title keeps its on-screen size, a card that is not `--wide` hides its body, the selection ring
stays 2px on screen.

CSS (`node-canvas.css`, tokens only; component-local `--node-w` 14rem, `--port-d` 10px,
`--wire-w` 1.5px, `--nc-zoom` written by the view): `.nc-stage` · `.nc-board` · `.nc-wires` ·
`.nc-nodes` · `.nc-node` (+ `__head`, `__type`, `__title`, `__io`, `__ports(--in|--out)`,
`__body`, `__status`; `[data-ink]` → `--node-ink`; `.is-selected`, `.is-lifted`, `.is-pop`, `.is-collapsed`, `.is-isolated`, `[data-state="error|stale"]`,
`--compact`, `--wide`, `--pill` + `__icon`) · `.nc-body` (+ `--stack`, `__pic`, `__line`, `__thumb`, `__stack`, `__swatches`, `__swatch`, `.is-paper`, `.is-clear`) · `.nc-nodebar__*` (+ `__item--tile`, `.nc-tile__icon`, `.nc-tile__label`) · `.nc-port` (+ `--in|--out`, `__label`, `__dot`, `__dot--multi`,
`.is-compatible`, `.is-incompatible`, `[data-type]`) · `.nc-wire` (+ `--<type>`, `--faint`,
`--pending`, `.is-related`, `.is-selected`) · `.nc-wire__label` (`--mid`, `--font-display`,
`--t-label-size`, a `--canvas-bg` halo `--space-1` wide via `paint-order: stroke`) · `.nc-wire-hit` · `.nc-marquee` · `.nc-live`.
**The capped card — `meta.icon` without `pill`** (Oct 9, 2026, ledger §2 *capped card*). `buildCard` adds
`.nc-node--capped`: the head becomes the pill's round cap (`.nc-node__icon`, `--space-8` circle on `--node-ink`,
white icon) + the name on one row, on the card's paper (no band, `background: none`), a 1px `--border` line under it,
`.nc-node__type` visually hidden (accessible name). The head keeps `data-theme="light"`, so a theme colour read inside it
is the light one — resolve it on the card. Ports, body, states unchanged. FVS: Figure, Variation (`fvs-figure`).
A card with no `meta.icon` (Rhizome) keeps the solid head.

**The pill — `meta.pill` / `meta.icon`** (Oct 8, 2026, ledger §2 *Node pill* and the rows after it — every
node but the Figure and its variations). A registry type whose `meta` has `pill: true` is drawn by `mount()`
(`buildCard`) as `.nc-node--pill`; `meta.icon` (any `Organica.icons` name) adds `<span class="nc-node__icon"
aria-hidden="true">` first in the head, filled with `Organica.icons.get(meta.icon)` (an icon works on any card;
a pill needs one). The pill = the solid head as a round cap with the icon (the library's own `.ico`: `--icon-lg`,
`--icon-stroke`) + the body (one fact); the overline and name stay in the DOM visually hidden
(`clip-path: inset(50%)`) — the card's accessible name — so the host shows the name in its panel. **Icon colour:**
always light (`--paper` inside the light-scoped head = white) except on the canvas ink in dark (the cover's
cream): black — `[data-theme="dark"] [data-ink="canvas"]:not([data-theme="light"] [data-ink]) .nc-node__icon`
(the board only; node-bar tiles are monochrome). `--pill-h` is component-local (1.5 × `--space-8` + 2 × `--space-2`); the radius is
`--pill-h / 2` + the 1px edge — a stadium, the radius rule's pill exception. **One fact:** a body holding a
picture (`.nc-body__pic`, `__thumb`, `__stack`, `__swatches`) hides its `.nc-body__line`; a body that is only a
line (`.nc-node--pill > .nc-node__body > .nc-body__line`) shows it, `nowrap`, display face, `--ink`. The body
has the same gap left of the picture as between it and the out-port dot. It keeps its body in the chip view;
no hover motion. **Dead:** `mount()` toggles `.is-isolated` on every card wired to nothing, on each wire
redraw — opacity 0.45, `grayscale(1)`, dashed edge (0.8 when selected) — until a wire lands on it.
FVS: Canvas `node-canvas`, Grid `fvs-grid`, Palette `palette`, Element `node-element`, Component
`node-component`, Set `node-set`, Cell rules `node-cell-rules`, Component rule `node-component-rule`, Repeat in
grid `node-repeat`, Composition `node-composition`, Rotate & mirror `node-transform`, Export `download`.

```js
{ meta: { id: 'grid', label: 'Grid', category: 'Foundation', pill: true, icon: 'fvs-grid', inputs: [], outputs: [{ name: 'grid', type: 'grid', label: 'Grid' }] }, compute }
```

**Card bodies — `Organica.nodeCanvas.body`** (Oct 8, 2026, ledger §2 *node bodies* — Foundation
first). HTML strings a host returns into `.nc-node__body` from `renderBody`; text is escaped:

```js
const B = Organica.nodeCanvas.body;
el.innerHTML = B.line('No region rules yet');                                  // .nc-body__line — caption, --mid
el.innerHTML = B.picture(Organica.aspectIcon(1080, 1350), '1080 × 1350 px');    // .nc-body > .nc-body__pic + line
el.innerHTML = B.picture(Organica.loomGridThumb(grid), 'Square lattice · 3 × 2');
el.innerHTML = B.swatches([paper, ...inks], { paper: true, text: '3 inks' });   // .nc-body--stack > .nc-body__swatches ('transparent' → .is-clear)
el.innerHTML = B.thumb(svg, 'Leaf wave');                                      // .nc-body__thumb — the work on paper, light in both themes
el.innerHTML = B.stack([svgA, svgB, svgC], '3 items');                          // .nc-body__stack — the first three thumbs, fanned
// a node-bar item as a tile — icon over name (the button keeps .nc-nodebar__item):
`<button type="button" class="nc-nodebar__item nc-nodebar__item--tile" aria-label="Add Grid">${B.tile(meta, 'Grid')}</button>`
```

`picture` takes any SVG drawn in `currentColor`: it is painted in the card's ink (`--node-ink`),
48px (1.5 × `--space-8`). Use the picker's own sources — `Organica.aspectIcon(w, h[, {dashed}])` for a
Canvas, `Organica.loomGridThumb(grid)` for a Grid (a Loom export **or** an already-resolved grid,
`loadLoomGrid`'s own output — Rhizome's grid port; since Oct 8, 2026). An async picture: render
`picture('', text)` first and fill `.nc-body__pic` when it arrives (FVS Grid, `gridPreviewModel`).
`swatches` chips are content colours (`--space-5` square, `--border` edge; `paper: true` = the first
is the ground, `.is-paper`, `--border-strong` edge). `thumb(svg, text)` = a saved piece of work in its own
colours on paper (`.nc-body__thumb`, 48px, `--paper`, `--border`, `--radius-md`, `data-theme="light"`);
`stack(svgs, text)` = the first three as thumbs fanned −4° / 0° / +4° (`--i`), each a third over the last.
`tile(meta, label)` = `.nc-tile__icon` (`meta.barIcon || meta.icon`, `aria-hidden`) + `.nc-tile__label` (Oct 9, 2026 —
replaced `pill` / `pillAttrs` / `.nc-pill__cap`, removed) — for a node-bar item: the button gets `.nc-nodebar__item--tile`
(icon `--icon-lg` monochrome `--ink` over the display-face name, `--paper`, `--border` edge, `--radius-lg`, min-height
2 × `--space-8`; a `.nc-nodebar__list` holding tiles is a 2-column grid, an icon-less item in it is centred as a tile);
`nodeBar()`'s drag ghost copies the class. `meta.barIcon` = an icon for the bar tile only, on a type whose card has
none (no consumer since Oct 9, 2026 — the FVS Figure now has `meta.icon`). No hover motion
(removed Oct 8, 2026). Consumers: FVS — every node but Figure / Variation; Rhizome grid (`‹n› cells`) and
colour (one chip + its hex), its node-bar items plain (no `meta.icon`, no hint line). Live: `/design-system/#node-bodies`
(every pill kind + a dead node) and `#node-canvas` (two real docks with tile items), both themes, self-checked.

Card look = ledger G3 (edge `--border-strong`, no shadow, at rest or lifted (Oct 8, 2026), 2px
`--ink` ring selected) + the solid head (Oct 8, 2026: the head is `--node-ink`; `data-theme="light"` on the
head, text `--paper` on black / blue, `--ink` on the rest; port dots filled with their ink). Motion = gesture feedback only (Oct 8,
2026): no hover motion on cards, icons or bodies (removed the same day), `.is-lifted` = `scale: 1.02` +
`rotate: -1deg`, `.is-pop` (scale 1.04, `pop()` in `mount`) on a card added after the first
render and on the card + port dot a wire lands on (dot 1.6), dot 1.3 on hover / `.is-compatible`;
individual `translate` / `rotate` / `scale` properties, so they compose with the position
`transform`; none under reduced motion.
Port label (`.nc-port__label`) = **outside the card, above the wire** (ledger §2, Oct 8, 2026): an
input’s left of its dot, an output’s right, `--space-1` from it, bottom at the dot’s centre
(`bottom: 50%`, `padding-bottom: calc(var(--space-1) / 2)`), absolutely placed and
`pointer-events: none` — it never widens the card, the wire runs under it. `--mid` on the board
(`--canvas-bg`); hidden with `__io` in the chip view. Nodes need room between columns for two labels.
Ports and body = **one shared row** (Diego, Oct 8, 2026): `.nc-node` is a grid (`head` row 1 · `__io` and
`__body` both in row 2 · `__status` row 3), the dots on the card edges over the body, so a card with many
inputs is as tall as the longer of the two — no empty band above the body. `__io` is `pointer-events: none`
except `.nc-port__dot` (the dots are positioned, so they stay above the body for the pointer); the body keeps
`--space-3` side padding so its controls clear the dots' `--hit-min` area at 100 % zoom (below that the
hit area grows inward — keep a body's own buttons off its top corners, where the first port sits).

**Helpers to build the node bar and the node search from** (promoted from the FVS Figure graph at
Rhizome, Oct 7, 2026 — the host keeps its own items and words):

```js
NC.nodeBar({ bar, panel, stage, icons?: { <cat>: iconName }, render(cat, panel), specOf(target) → spec|null,
             onAdd(spec, ev, overStage) })            // → { open(cat), close(), current() }
NC.search({ items: [{ label, hint, … }], title?, client: { x, y }, onPick(item), onClose?(), returnFocus? })  // → { close, el }
NC.portFor(registry, model, type, params, from)    // → the port of a NEW node of `type` that takes the wire `from` ({node, port, dir}), or null
```

- **`nodeBar`** wires a `.org-dock` (see below): the `[data-cat]` buttons in `bar` toggle the one
  `panel` (`aria-expanded`, panel `aria-label` = the category, `inert` when closed, `data-open`);
  the host fills it in `render`. Any element `specOf()` recognises is **dragged** onto `stage`
  (a `.nc-nodebar__ghost` follows the pointer on `<body>` — the dock is transformed — and
  `onAdd(spec, ev, true)` fires on a drop over the stage) or **clicked** / Enter / Space
  (`onAdd(spec, {type:'click'}, false)` — the host places it, e.g. at the centre of the view).
  Copy is the host’s: FVS *Foundation · Content · Rules · Output*, Rhizome *Source · Process ·
  Output* (`docs/UI-COPY.md` §2).
- **`search`** — a small dialog at a screen point (`role="dialog"`, name and placeholder *Search
  nodes*): type to filter (label or hint), ↑↓ Enter to pick, Esc closes and returns focus, an
  outside pointer-down closes. One open at a time; at most 12 rows; nothing found → *No node matches
  “‹query›”*. `title` = the heading for a wire drop (*Nodes that connect to ‹Port›*).
- **`portFor`** — for a wire released on the empty board (`onWireDrop`) or a port double-clicked:
  which port of the new node to connect. It probes a copy of the model with the new node added,
  so variable-input types work. Filter the search items with it, then `ctl.connect` the result.

CSS: `.nc-nodebar__panel · __hint · __empty · __list · __item · __ghost` (+ `body.nc-is-dragging`)
and `.nc-search · __head · __q · __list · __item (.is-current) · __hint · __none` — tokens only,
moved from `fvs/fvs.css`. Live reference: `/design-system/#node-canvas`.

**Graph menu** (promoted from FVS + Rhizome, Oct 7, 2026 — ledger O-39): the floatbar's file menu
for a board. The host writes the markup (copy it from `rhizome/index.html` `#btn-rz-graph` /
`#rz-graph-popover`: an `.org-popover-wrap` holding the button `.org-floatbar__btn--wide.nc-graph-btn`
> `.org-floatbar__label.nc-graph-btn__label` + `.nc-graph-btn__chev[data-icon-slot]`, and `.org-popover.nc-graph-pop`
with *Saved graphs* select, *Graph name* input, Save, Delete, New graph, Open file…, Save as file and a
hidden `type=file` input); the module wires it. The name's font comes from the shared `.org-floatbar__label`
(`shared/floatbar.css`, Dec 10, 2026 — O-155); `.nc-graph-btn__label` is only the hook for the unsaved dot
(`.nc-graph-btn.is-unsaved .nc-graph-btn__label::after`) and for FVS's Project-name ellipsis (`fvs/fvs.css`
`.fvs-project-btn .nc-graph-btn__label`) — a label without `.org-floatbar__label` falls back to the mono.

```js
const menu = NC.graphMenu({
  els: { button, popover, saved, name, save, del, newGraph, open, file, input },
  store,                 // Organica.presetStore(tool) — entries { model, name?, savedAt }; a bare model also reads
  getModel(),            // the board's model now
  load(model, name),     // put a model on the board (the host refits, re-renders its panel…)
  normalize?(model),     // how a stored model reads (an older format); also used to compare “saved?”
  hidden?(name),         // store keys that are not saved graphs (FVS: its autosave slot)
  fileTool, fileName?,   // the `tool` field of a graph file; base file name when the graph has no name
  openFile?(data, file), // a file that is not a graph: return true if the host opened it (FVS: a Figure recipe)
  onSaved?(),            // after the store changed (the host's autosave)
  dirtyKey?,             // Organica.dirty key set while the graph is unsaved
});                      // → { sync(), name(), setName(n), use(model, name), keepUnsaved(), savedAs() }
```

- A graph never saved is kept as *Untitled n* before another replaces it (New graph, a saved graph,
  a file), so New graph is not armed; Delete stays armed in the markup.
- Unsaved = the board has nodes and differs from its saved entry (nodes, edges, sections compared
  after `normalize`): the button gets `.is-unsaved` (a `--mid` dot after the label),
  `aria-description` *Not saved*, and `Organica.dirty.set(dirtyKey)`. Call `menu.sync()` after
  every model change (Rhizome: `onModelChange`; FVS: its autosave).
- Notices (`Organica.notice`): *Graph saved* · *Graph deleted* · *Graph file saved* · *Name the
  graph first* · *The current graph was saved as “‹name›”*; error *That file is not a graph* /
  *That file could not be opened* (unreadable JSON). Copy: `docs/UI-COPY.md` §2.

CSS: `.nc-graph-btn` (`.is-unsaved`) · `__label` · `__chev` and `.nc-graph-pop` (18rem) in
`shared/node-canvas.css`. Consumers: FVS Figure graph, Rhizome.

**`chordShim(root)`** (public since Oct 11, 2026 — `Organica.nodeCanvas.chordShim`; `mount()`
and `nodeBar()` always ran it on their own stage / panel since Oct 9): a mouse that reports a
button already held (a stuck side button — `buttons` 8 / 16) sends a chorded `pointermove`
instead of `pointerdown` and `pointerup`, so every pointer gesture under `root` stays dead. The
shim rebuilds the press from the mouse events (a `pointerdown` on the pressed element,
`pointermove`s, a `pointerup` at the release) and releases any pointer capture on the way in and
out. Call it once per root that has its own pointer gestures and is not inside a mounted board.
Consumers outside `mount()`: FVS's step boards (each step's view, `fvs/js/16-board.js`), the
Library rail panel and the floatbar (its hold-to-confirm), `fvs/js/18-step-boards.js`. Test:
`scripts/test-fvs-boards.mjs` (clean + side button held), `scripts/test-figure-board.sh`.

**A board without nodes** (Oct 11, 2026 — FVS's step boards, `docs/FVS.md` §13): Element,
Component and Symbol each sit on `.nc-stage` > `.nc-board` with `Organica.createZoomPan`
(`infinite`, `panAlways`), their sheets labelled with `.nc-frame__label` (+ `.nc-frame__input`
for a rename) and selected with `.nc-marquee` — the board's stage, pan / zoom cursors
(`.nc-stage--pan`, `--dragging`, `--far`) and section label, **not** `mount()` or cards.
The FVS-only part (sheets, rings, the single view) is `.fvs-board-*` in `fvs/fvs.css`.
**A filled section** (Dec 4, 2026 — ledger §2, FigJam's sections; restyled the same night to FigJam's look):
`.nc-frame.nc-frame--filled` — a background in `--section-c` (default `--paper`, White) and a quiet edge, 1px
`--border-strong` kept 1px on screen at any zoom (`calc(1px / var(--nc-zoom))`); selected (`.is-selected`), the edge
and a 1px outline in `--guide`. Its colour by key on any ancestor or itself,
`[data-section-colour="white|lilac|yellow|mint|blue|pink"]` → `--section-<key>` (`shared/tokens.css`; `white` and no
attribute = `--paper`). **A light work surface in both themes** (Diego, Dec 10, 2026, ledger §2 O-129 a): the tints have no dark value and `[data-theme="dark"] .nc-frame--filled` takes the light palette (`shared/tokens.css`, beside `.org-stage`), so White stays white in dark and everything **inside** the frame is black on light — a title placed as the frame's child is too (on the dark board, a light pill); a consumer that wants the title to follow the theme puts it outside the frame (FVS) or marks it `data-theme="dark"` in a dark scope. A White swatch outside a section marks itself `data-theme="light"` (`[data-section-colour="white"]` resolves `--paper` where declared). Its name is a `.nc-frame__label.nc-frame__label--title`: a **title pill** floating above the
frame, never on its edge — `--panel` fill, 1px `--border-strong` edge, `--radius-lg`, `--fs-xl`, `--ink` (the consumer
places it). The morning's `.nc-frame__label--tab` (a tab in the section's colour, `--paper` text) is gone. First
consumer: the FVS Element board — one section per Element, drawn under its sheets, never picked
(`fvs/js/18-step-boards.js` `drawSections`; the title is the Views sheet's label, placed by `fvs/fvs.css`; the colour
dot at its right end and the corner handles are FVS-local, `.fvs-section-colour` / `.fvs-section-handle`). The same day's Element → Components **wire** (`NC.wirePath` from
`fvs/js/16-board.js` `drawConnectors`, `.fvs-board-links`) was removed with it: `wirePath` is again used by `mount()`
only. A board's own extras redraw through **`B.onRings`**, called by `drawRings`; sheets that move with another without
being selected are **`B.carry[id] = [ids]`** (drag and arrow nudge, `fvs/js/16-board.js`) — not `B.links`, which select
together.

### `Organica.createZoomPan` — three opt-ins for a node board (Oct 2026)

`shared/core.js`. Every existing caller is unchanged (the defaults are the old behaviour).

- **`infinite: true`** — zooming out to `min` no longer snaps the pan back to 0,0 (an image tool
  wants that; an infinite board does not).
- **`dblclickReset: false`** — double-click no longer resets the view; it belongs to the board
  (FVS: open the node search; Compose later).
- **`setView({ zoom?, panX?, panY? })`** — on the returned object: set the view outright (zoom
  clamped to min…max) — Fit all / Fit selection, restoring a saved view
  (`localStorage['organica.fvs.figure-view']`).

The returned object is now `{ zoomBy, reset, apply, setView, zoom, pan }`; the other options
(`canvas, wrap, min, max, isReady, onChange, panAlways, panStart`) are as before.

### The top floatbar — `.org-floatbar--top` (`shared/floatbar.css`, Oct 28, 2026)

CSS only. The same bar as the actions floatbar, mirrored under the header (`top: --header-h + --space-3`; `--header-h`
from `header.css`, 0 without it); its tooltips and popovers open downward. For navigation only — FVS's steps
(`#fvs-stepbar`, toolbar *Steps*, ledger O-63). A direct child of `<body>`, before the actions bar; code that looks
the actions bar up says `:not(.org-floatbar--top)`. Live reference `/design-system/#floatbar-top`.

**`.org-floatbar--start`** (Dec 4, 2026 — Diego, FigJam's file bar): any floatbar in the stage's left corner instead of
centred — `left: var(--space-5); transform: none` (the dock's column); its popovers open from its left edge, and a wide
button's (`--wide`) tooltip too, so nothing leaves the screen. FVS's Steps bar carries it (`org-floatbar--top
org-floatbar--start`); the actions bar stays centred. Figure's Compose view clears it (`.fg-compose` top padding).

### The left dock — `.org-dock` (`shared/floatbar.css`, Oct 2026)

CSS only, no module. The optional left slot of the Tool template (ledger O-30 / O-31,
`docs/UI-SHELL.md` "Left dock"): `.org-dock` (fixed, left `--space-5`, vertically centred,
`z-index` 150, `pointer-events: none`) holding two **sibling** `.org-floatbar`s —
`.org-dock__bar` (vertical toggles, 3rem wide, tooltips to the right) and `.org-dock__panel`
(one panel, opaque like every floatbar since Oct 8, 2026; `data-open="true"` shows it, slides in on `--dur-base` / `--ease-out`;
`.is-dragging-away` = half opacity while something is dragged out) — plus `.org-dock__sep`.
Never nest them: each is its own `.org-floatbar`, on its own compositor layer (`will-change: transform`) with its own cached shadow. The dock is transformed, so
a drag ghost or popover goes on `<body>`. The tool wires `aria-expanded` / `aria-controls` on the
toggles and `inert` on the closed panel. One occupant per tool step — FVS: the Library rail
(`#fvs-rail-dock`, Element / Component / Symbol) and the Figure graph's node bar
(`#fg-nodebar-dock`). A node board under it passes `fitInset.left`. **Hide it with the `hidden`
attribute**: `.org-dock[hidden] { display: none; }` (Oct 7, 2026) — without that guard the
`display: flex` above beats the UA `[hidden]` rule, and FVS's node bar stayed on every step, over
the Library rail. Promoted from the Library
rail at its second vertical occupant. ~~The Suggest dock (`#btn-sug-dock` + `#fvs-sug-panel`,
horizontal, above the floatbar), the same pattern turned sideways, FVS-local~~ — **removed Oct 11,
2026**: the Symbol's variations are a sheet beside the Symbol on its board (`#board-variations`,
ledger §2). Reference: `/design-system/#dock`.

---

## 3. Backlog — concerns queued for the same treatment

| Concern | State today | Canonical target |
|---|---|---|
| **Palette** | Done 2026-08-30: all 14 colour-picker tools on `Organica.palette.swatch`, aliases removed, TuneSutra `setActive`, Vortex `.color-*` overrides dropped (adopts shared 18×18), livingpath's bare `<input>` → `.color-row` + `palette.swatch`. | — |
| **App shell** | Done 2026-08-30: new `shared/shell.css` owns the reset / `body` / `#app` / `#canvas-wrap` / `.org-stage` / `#zoom-hud` / `#drop-hint`. 14 tools link it and deleted their local copies (Genesis / Rhizome / Flexible Visual System keep their own canvas surface; still get the surface palette). Surface palette (`--ink`…`--border`) + `--danger` moved to `tokens.css` as defaults. `shared/_template.html` refreshed. | — |
| **Modal** | Done 2026-08-30: `.org-modal` / `__panel` / `__header` / `__title` in `panel.css`; Genesis (×2), Flexible Visual System (×2), Colornet (×1) retrofitted (backdrop + panel skeleton shared, `display` toggle + inner content stay local, width via `--org-modal-w`). | — |
| ~~`.upload-btn` / `.org-file-input`~~ | **Done 2026-08-30.** `.upload-btn` in `panel.css` (Camo Turing / Soul exact; Pollen / Membrane / Spore keep a 1-line delta; Genesis keeps a softer hover + bottom margin). `.org-file-input` on all inline sr-only `<input type=file>` blocks (komorebi / halide / spore / pollen / soul / colornet / membrane / camo-turing / fvs / genesis). | — |
| **`.org-layer-card`** | Done 2026-08-30: skeleton (border/head/body) in `panel.css`. First aliased `.layer-card` / `.chan-card` onto it, then (same day) **renamed both outright** — Colornet's `.chan-card*` → `.org-layer-card*` (incl. `.chan-card--armed` → `.chan-armed`), Camo Turing's `.layer-card*` → `.org-layer-card*` (incl. its 2 card-builder `querySelectorAll`s). Aliases deleted; only `.org-layer-card` remains. Each tool keeps its own inner controls + real deltas (Colornet's rounded corner + `.chan-armed`). | — |
| ~~Membrane `rmxColorAt` / Camo Turing `rmxLerpColor`~~ | **Not drift — a different colour lineage, kept separate on purpose.** Both port Camo Turing's *GLSL* `rmxColor()` (posterize = `floor`; tonernd = smooth lerp, ±1.5; Camo's lerp is in the renderer's linear working space to match `DISPLAY_FRAG`). `Organica.palette.colorAt` is the *Pollen* lineage (posterize = `round`; tonernd = discrete stop, ±1.2; sRGB lerp). Merging them would shift Membrane's RMX output and break Camo's SVG-vs-canvas match. Comments in both files now say so. | — |
| ~~zoom/pan~~ | **Done 2026-08-30.** CSS in `shell.css`; the JS — Spore, Pollen, Halide's ~55-line inline `applyZoom`/`zoomBy`/wheel/pan/⌘± copy — replaced by one `Organica.createZoomPan({canvas, wrap, isReady, onChange})` call + a 1-line `resetZoom()` wrapper (kept global — the HUD `onclick` + image-load path call it). Spore *gained* the ⌘± shortcuts + pre-wheel slider-blur. | — |
| `mulberry32` | core (canonical) + ~9 inline tool copies. (`transformer.js`'s copy is a deliberate guarded fallback — `Organica.mulberry32 ? … : mulberry32Fallback` — so it works standalone; leave it.) | depend on `Organica.mulberry32` |
| Seeds panel (tabbed Genesis/SVG/Text source picker) | **Component shipped** `2026-08-30` — `shared/seeds-panel.js` + `seeds-panel.css`. `Organica.seedsPanel({target,tabs,slots,subControls,extraControls,genesis,text,svg,image,applyMode,onSeed,onTabChange,onFontReady,onError})` → `{el,getTab,setTab,getDescriptor,getSVGString,apply,emit,slot,refreshGenesisGrid,setFont,setText,destroy}`. Polymorphic on `typeof target` (element = generate / string = attach). Emits BOTH `svgString` (canonical vector) **and** a raw `descriptor` — each tool keeps its own model step. `.PRIMORDIAL` is the shared curated form list — **since 2026-08-30 it is the 13 Genesis Base Seeds** (`[1,2,3,7,9,13,14,21,26,28,37,41,56]`), the same set `forms.js` was reduced to; there is no longer a "subset of a bigger catalog" distinction. Pollen and Spore keep a local literal copy of the 13 (they don't load `seeds-panel.js`) with a `// keep in sync with shared/seeds-panel.js` note; both `.filter(n => F[n])` so a shrunk `ORGANIC_FORMS` degrades safely. **Adopted:** Membrane (Procedural + Image as custom slots, Text built-in with `preloadFont:false`, `onTabChange` = reseed dispatch), **Camo Turing** (2 instances `seedsB`/`seedsA`, `idPrefix`, `applyMode:'manual'`, `genesis.bakeGeometry:true`, `allowFontUpload`; Mode/Size/Two-seeds/famine + Apply stay as plain markup siblings; `rasterizeCurrentSeed`/`rasterizeShapeA`/`applyPaperImageMode`/`rasterizeTextSource` rewired to `getDescriptor()`/`getSVGString()`; the local `rasterizeGenesisSource` kept — parameterised by `formId` — only for the `window.test*` probes). **Living Path** takes only `Organica.seedsPanel.PRIMORDIAL` (the last byte-identical copy of the curated list, was in 5 files) — its own Font/SVG/Genesis picker stays bespoke: `.seg`/`.drop`/`.forms` markup, visible drop-zones, an OTF-export "Font" workbench, and it links none of the shared panel CSS. A full adoption is gated on Living Path moving to the shared shell (its own pass). | done |
| ~~file drop-zone / `.upload-btn`~~ | **done 2026-08-30** — `.upload-btn` + `.org-file-input` in `panel.css`, `#drop-hint` / `.drop-icon` in `shell.css`. | — |
| `Organica.zip` (store-only writer) | **Live again `2026-09-08`.** `shared/zip.js` — `Organica.zip()` → `{add(path, data), blob()}`, STORE-only (method 0) + CRC32, synthesises directory entries. First shipped for Mote's SVG-sequence export, deleted `2026-09-01` with that feature, **re-added** for Living Path's Phase-3 UFO + `.designspace` bundle export (`shared/ufo-export.js` writes the file map, `zip.js` packs it). Still a candidate for **Colornet's "Batch"** (currently sequential downloads with a 220–350 ms anti-burst delay). | shared |
| floatbar video/PNG export (`canvas.captureStream` + `MediaRecorder`) | **Done `2026-08-30`** — `shared/recorder.js` (no paired CSS, ships no UI). `Organica.recorder({canvas,tool,fps,duration,durationPadMs,onStart,onStatus,onStateChange})` → `{toggle,start,stop,isRecording}`. `canvas` may be a function (p5 tools whose canvas isn't up at construct time). Merged best version: superset 5-entry MIME list (`mp4;avc1`→`mp4`→`webm;vp9`→`webm;vp8`→`webm`), extension **sniffed from the negotiated `mediaRecorder.mimeType`**, `duration` omitted = manual-stop / number|fn = auto-stop (Pulsar `loopSec`+`90ms`). **Adopted:** Pulsar, Camo Turing, Vortex, Membrane (each keeps its own floatbar button + wiring). | — |
| ~~`syncColor` single-swatch~~ | **done** (2026-08-30) — every production tool on `Organica.palette.swatch` attach mode; `shared/_template.html` refreshed the same day. | — |
| inline `style="display:none"` toggles | **Done Oct 25, 2026**: 256 inline toggles in 22 tools → `hidden`; every `el.style.display = '' / 'none' / c ? … : …` → `el.hidden = …` (~410 writes, 7 reads), any other value → `Organica.display(el, v)` (`shared/core.js`); `[hidden] { display: none !important; }` in `shared/tokens.css`. The helpers (`show()`, `toggleRow()`) and the built ids went with it, since their bodies were the writes. Checked by a visibility trace of every panel control on 30 pages, before / after | `Organica.display()` + `hidden` |
| **Print size / DPI** | **Done 2026-09-07** — `shared/print-size.js` (pure math: `UNIT_TO_MM` incl. `in`, `toMM`/`mmToPx`/`pxToMm`, a from-scratch PNG `pHYs`-chunk writer `embedPngDpi`, `bleedBox`/`cropMarks`/`cropMarksSVG`/`drawCropMarksCanvas`) + `shared/print-size-panel.js` (`Organica.printSizePanel(target, opts)` → the shared Screen/Print `.seg-ctrl` panel — an explicit, always-visible mode choice, not a unit dropdown that silently grows fields). Screen is the default and every consumer's Screen-mode export is byte-identical to before this landed. **Adopted by all 5 planned tools:** Loom (bespoke Screen/Print split — it already had a real unit selector, so it didn't need the shared panel, just the math module + its own DPI field), Pollen, Spore, Halide, Flexible Visual System (panel title "Print (selection)" — its trim is the selected Component's own square frame, not a canvas). Each tool's raster export gains a bleed-inclusive canvas (flat-fill background extension + crop marks — v1 discipline, no per-generator/mark/region edge extrapolation) + a real embedded PNG pHYs chunk; each SVG export wraps the *same* inner markup a Screen-mode export already builds (`buildPointsMarkup`/`buildSVGInner`/`buildComponentSVGBody`/etc. — one shared body-builder per tool, split out as a pure refactor) in a physical-mm document with bleed + crop marks. **Extended, same phase (Colornet print-production pass, still Sep 2026):** `lpiToPx(lpi,dpi) = dpi/lpi` (real screen-ruling cell size, no trim-size dependency) + `registrationMarks`/`registrationMarksSVG`/`drawRegistrationMarksCanvas` (crosshair-in-circle marks at each trim edge's midpoint, never the corners crop marks already occupy) — Colornet joined the panel (its own AM "Lineature" now ties to real DPI/lpi instead of an abstract mask-resolution ratio), and gained a real per-plate SVG export alongside its existing PNG. **Deliberately not built:** JPG DPI (JFIF APP0, not a PNG pHYs chunk). | — |
| **Plate export (N discrete inks → N files)** | **Done, same Colornet phase** — `shared/plate-export.js` (`Organica.plateExport.run(count, {build, stagger, onDone})`, generalizing Colornet's own inline per-channel PNG loop) + `shared/palette.js`'s `rmxIndex`/`isSplittable` (the discrete-classification core `rmxColor`'s own posterize/random/tonernd branches already implemented, pulled out so external callers can classify a point/mark by ink without re-deriving the colour math — `isSplittable(mode,submode)` is the UI gate: false for `'tone'`, false for any non-`'rmx'` mode). **Adopted by Colornet** (per-channel plate PNG/SVG, forced black-on-white/transparent per plate, registration marks added), **Pollen** (per-point, classified via `rmxIndex` since Pollen never stores a resolved colour — `buildPointsMarkup`/`paintPoints` gained a `forceInk` override), **Spore** (per-mark, a plain colour-equality filter since Spore's marks already store a resolved `.color` string — `buildSporeMarksMarkup`/`paintSporeMarksScaled` gained `forceColor`). Extracted at the 2nd+3rd real consumer (Pollen, Spore) alongside Colornet (1st) — this repo's own "extract at the second consumer" convention. | — |

---

*Organica · Updated August 2026*
