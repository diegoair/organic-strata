# Flexible Visual System — User Manual

> Organica · Flexible Visual System — Element (with its Components) → Symbol → Figure
> Live: [theorganicalanguage.vercel.app/fvs/](https://theorganicalanguage.vercel.app/fvs/)
> Last updated: October 13, 2026 (§5 Component rewritten and checked against the code; Split) · Dec 3, 2026: Element and Component one step (§2, §5, §7, §13 — Phase 1, data unchanged) · Dec 4, 2026: the Board group, New element as a Square (§2, §5, §7, §13 — O-120, O-124, O-125); the Element board's sections — colour, Hide contents, Tidy up (§13; they replace the link line and the area that followed); the same night the sections in FigJam's look — title pill, colour dot, corner handles, Hide contents and the floatbar's Section group removed (§13)

---

## 1. What Flexible Visual System does

Flexible Visual System is a **rule engine for visual patterns**, modelled on Figma's own
Elements → Components → Symbols chain. You author one small shape, then
compose it with rules — so a whole pattern stays coherent and every result is a
real symmetry, not noise. Everything is vector: one `<path>` per cell, the
preview **is** the export string, and PNG rasterises the same geometry.

Vanilla HTML/CSS/JS, no build step: `fvs/index.html` (markup) + `fvs/fvs.css` + native ES modules in
`fvs/js/` (split out of the single file, Oct 2026 — see §11 Architecture).

---

## 2. The three steps — Element · Symbol · Figure

The **Steps** bar at the top (`#fvs-stepbar`, `.org-floatbar--top`, since Oct 28, 2026) moves along the chain; each
step builds on the one before.

| Step | What you make | Built from |
|---|---|---|
| **Element** | The Seed shape and how it is drawn — several Elements side by side on its board — **and its Components**: the Element repeated on a small grid by a rule, drawn under it in its section (Dec 4, 2026) | a Seed type, its extras, Look & place, Palette, layers, Divide into parts; for the Components the Grid, a **rule**, Transform axes, Colourways (§5); cells edited one by one in Component Edit |
| **Symbol** | A larger grid inside a Canvas whose every cell holds a saved Component or Element | a grid generated in the canvas; Suggest proposes variations |
| **Figure** | A figure made of those, as a node graph | saved Elements, Components and Sets, rules, variations (§12) |

**Element and Component are one step** (Dec 3, 2026 — Phase 1 of *Element with Repeat*, plan
`~/.claude/plans/analizza-su-come-element-clever-willow-of-3ee90b14-6214-4345-82f1-b4187c38c17f.md`, local; ledger §2 2026-12-03). A **Component** is an Element repeated: a saved
Component is a saved Element plus a grid and its cells, and a 1×1 Component is already *one Element on its own*
(§5.1). The step bar has no Component button; the Element board shows each Element as a **section** with its **Generated components**
under it (§13, Dec 4, 2026); the panel and the floatbar follow what was pressed last on the board — the Element's sections
and actions, or the Component's (Dec 4, 2026, §5, §13; both blocks one under the other Dec 3); the Library view lists
saved Elements and Components in one group, **Elements and Components** — the Elements first, then the Components, each
newest first (O-120, Dec 4, 2026) — and the Library rail in two, **Elements** and **Components** (Diego, Dec 4, 2026, late) (§7). The
floatbar opens with a **Board** group — **New element** · Save all components to library · Undo · Clear board (O-125,
Dec 4, 2026; §5, §13). Component Edit (§5.6) is unchanged and
is the one place the internal `'component'` step still shows (`setTier('component', {edit: true})`); asked for
anywhere else — `?step=component`, a saved Component opened, a recipe, an old caller — it lands on the Element step
with that Component in focus (`shownStep`, `12-shell.js`). **Phase 1 changes the UI only**: the two libraries
(`fvs-element`, `fvs`), Symbol cells and Figure nodes keep their two kinds; one library (Phase 2) and one kind of saved
item in the Symbol and the Figure (Phase 3) are planned, Phase 3 after Diego's call on copy vs reference in a Symbol
cell (ledger §1). The word for the repeated thing stays *Component* until Diego decides (ledger §1).

(Until Oct 2026 the fourth step was **Grid**, tiling a Symbol; it became the Figure step, §12. Until Dec 3, 2026
there were four steps, Component the second.)

---

**The boards** (Oct 2026, §13) — Element and Symbol each sit on an infinite board, the
way Figure does (Component had its own until Dec 3, 2026; its Components now sit on the Element board): the wheel zooms it, **Space / ⌥ + drag** or the **middle button** pans it,
**Shift+1** fits everything, **Shift+2** the selection. A plain click keeps doing what it does
(select cells, drag borders). **Component Edit** is the (internal) Component board's single view and keeps its
own zoom (wheel, Space-drag, *reset*). ⌘+ / ⌘− / ⌘0 are the browser's (the old gallery zoom on them
is gone); the candidates sit on the board at 2×.

## 3. Element

- **Seed type** — Arc, Arc truchet, Blob, Chevron, Circle, Cross, Drop, Lens,
  Polygon, Segment, Square (value `roundedrect`, was *Rounded rect* until Oct 5, 2026), Star, Triangle, Wedge (alphabetical), plus
  **Freehand** (draw with bezier anchors), **Custom** (an uploaded SVG) and
  Seeds picked from the **Genesis library** (its 13 Base Seeds + your own Genesis seeds — the
  **Genesis seeds** group of the Library view, §7). An uploaded SVG and a Genesis seed come in
  **whole** through one import (its Proportions set from the ink when it isn't square — §3a′, Oct 23, 2026) (`useSvgAsSeed` → `svgToTileGeo`, Oct 6, 2026; it was the first shape
  only): every visible shape united, strokes outlined with their own width / caps / joins, evenodd
  holes kept, transforms and clip paths applied (the viewBox too), hidden layers and zero-opacity
  groups skipped, white / near-white paint treated as Paper (a background rect) unless it is all there
  is. A file it can't read falls back to the old first-shape reader and its error. Measured: 19
  upload-style cases + the 13 Base Seeds at IoU ≥ 0.95 against their source (geometry ≥ 0.997 at
  high resolution). Each type has its own
  *extras* — corner styles, curvature, outline, twist and so on — listed from
  one shared table (`Organica.shapes.EXTRAS`), the same one Genesis Create uses.
- **Shape** (the section, was *Seed*, renamed Oct 4, 2026). Every Seed lists its controls in the
  same order:
  1. **Type** (the preset shortcut).
  2. Proportions.
  3. **Rounding**, then **Rounding style**, then Edge curvature.
  4. The shape's own details (taper, twist, lean…).
  5. Repeats inside the shape (Dashes, Petals, Stack, Lines, Rays…).

  One name per idea, in every shape:
  - **Rounding**: was Corner radius / Corner rounding / End rounding. Star keeps Tip / Valley rounding.
  - **Rounding style**: was Corner style.
  - **Dashes + Dash gap**: Arc and Arc truchet's Segments + Segment gap.
  - **Thickness**: Chevron / Cross Arm width, Arc truchet Arc ratio.
  - **Bands**: Arc truchet Arc count.
  - **Hole**: the hole of Wedge. Circle → Ring says **Opening**, so it is not confused with Perforated's *Holes*. Star keeps *Inner radius* (its point depth).
  - **Width / Height** (Nov 25, 2026, ledger O-98 a): the Square's, and the Circle's too — an oval. The Circle's
    (`circleWidth` / `circleHeight`, 5–100, in `CIRCLE_PARAMS` but not passed to `circleAdvanced`) scale its path
    about the cell centre, x and y apart (`ovalOf`, `Organica.shapes.scalePathAbout(d, [sx, sy], 50, 50)`); 100 × 100
    is the circle, byte-identical. An oval offers the generic Division methods (`partFrameOf` → `any`).
  - **Wedge › Type** (Quarter · Half · Three-quarter · Custom) sets Angle, Hole and, since Nov 25, 2026 (O-98 c),
    **Rotation**: 45° for Quarter and Three-quarter, so the straight edges lie on the cell's axes, 0 for Half — the
    Element's Rotation, or the active layer's in a stack (`WEDGE_PRESETS` [angle, hole, rotation]). Type reads only
    Angle + Hole, so a wedge turned by hand keeps its Type.

  These labels are FVS's own (`FVS_EXTRAS_LABELS`; the order of rows built from the shared table:
  `FVS_SEED_ORDER`). The shared table keeps its labels for Genesis. Ids and saved keys are
  unchanged.
  **Split** sits right under the shape picker (its own section until Oct 4, 2026):
  - *Split* is a sub-label; the buttons take the whole row under it, then *Show cut grid*. On a
    **Square** cell: All · TL · TR · BL · BR (named *Top left quarter* …). On a **Circle /
    Triangle / Hexagon** cell it is a **fan** from the cell's centre, one cut to each corner
    (Circle 4 at 45°, Triangle 3, Hexagon 6), slices numbered clockwise from the top: All · 1 … n
    (*Slice n*) — `splitPlan(cellShape)`, engine (`7ad35d5`, Oct 13, 2026). A cell-shape change with a
    Split on puts the whole shape back.
  - The cut is made on the shape **as drawn** (Scale / Move / Rotation / Width / Length applied), at
    the **canvas** centre: the cut grid is the whole Element canvas (the 0–100 cell), not the
    shape's box (`525dac6`).
  - It is a real geometric cut: the piece is a custom shape internally, but the **Shape picker keeps
    the name and icon of the shape it was cut from** (*Polygon*, never *Custom (uploaded)*) and the
    custom row leaves the list meanwhile; picking the shape, or All, gives the whole shape back
    (`d4ac8ad`, Diego, Oct 13, 2026). A piece keeps the whole shape's placement (`placed`), so a
    non-square cell's fit never moves it again.
  - **With layers, each layer is cut on its own**, in place, and keeps its ink, role and look (a
    divided Element's part layers too); a layer with nothing in the kept pieces draws nothing; All
    restores them exactly (`splitLayersApply`, `state.splitOriginalLayers` — `4a99398`, Diego, Oct 13,
    2026; until then the stack was merged into one shape).
  - **Save as Seed** (shown only while a piece is cut) saves the kept silhouette as one shape, named
    in words — *Polygon · slice 6*, *… · top left quarter*. No message after saving.
  - It sits under the picker on purpose. Cutting hides the shape's own rows, which are below it, so the buttons never move under the pointer. At the end of the section they jumped up ~256 px on the first cut.
  - The status line is for problems only. The pressed button says what is kept.
- **Segment** is a filled bar: *Length*, *Thickness* (% of the cell, default 8) and
  *Round ends* (off by default — square ends). It shows in Fill style like any other
  shape; picking it turns *Rounded caps* off (they only matter in Stroke, where the bar is
  outlined) and leaving it gives them back. **Repeat X / Y** split the canvas into tiles
  and put one copy in each, so the copies always fill the whole canvas; **Space X / Y** are
  the gap between copies as a % of a tile (0 = touching). Rays then turn the whole grid;
  if the bar's thickness pushes past the canvas it is fitted back in. Segments saved before
  this (plain lines) are drawn as bars too.
  **Where the line folds** (Oct 29, 2026 — Diego: *"con wave e altre trasformazioni non mi sembrano che funzionino bene
  i segmenti"*): a plain offset of the line, turning tighter than half the bar (a high Wave, many Wave cycles, a thick
  bar, a Repeat that squashes the line), turned back on itself and left teeth and spikes. Now a line with a point where
  it turns tighter than 1.05 × the half width, or a corner over 20°, is drawn as its own stroke (`segmentBar`,
  `engine/01-geometry.js`): the ribbon is cut at each such point, a 24-gon (or two thin triangles on a gentle turn)
  of the half width covers it, and the pieces of that one line are united with Paper.js, from fewer points (one every
  15 % of the half width at most, within 1 % of the line, the first and last segments kept). Lines are never united
  with each other (every ring winds the same way, nonzero fills the overlaps); a copy that is only shifted (Repeat,
  Lines) reuses the union (`_segFoldCache`). A butt end keeps no notch: next to a steep start the browser's own stroke
  leaves one, the bar fills it. A line that never folds is drawn as before, byte for byte. Test:
  `scripts/test-fvs-segment.sh` (the bar against the line's stroke drawn by the browser, rasterised).
  As a **second layer**, a Segment gets the full canvas: a new layer starts at Scale 0.6 (so
  it shows on top of the one below), and choosing Segment on it sets Scale 1 so its repeats
  fill the whole canvas, not the central 60%. Going back to another shape gives 0.6 back; a
  placement you set by hand is always kept.
- **Layers** — a multi-layer Element, one lean row per layer (top first), with **+** in the
  section header. Each row: **⠿** drag to reorder — press anywhere on the row's head (grip or
  name), move, drop on another row (upper half = above it, lower half = below; a drop that would
  leave it in place takes that row's place, so two layers always swap) — or ⌥↑ / ⌥↓ on a focused row · the shape's
  icon tinted with its ink + its name (click = edit it) · **eye** to hide it (a hidden layer is
  skipped everywhere, exports and colour variants included) · **role icon** — click cycles
  Filled → Subtraction mask → Mask → Pattern (§6a) · **colour dot** — opens the palette: *follow cell
  colour* or an ink (off for mask layers) · **copy** on hover — *Duplicate layer*: the copy right above it, same shape,
  look, place, role, ink and colour group, a new id, and it becomes the edited layer (not on a division's parts; Oct 29,
  2026) · **bin** on hover. The active row opens **X / Y /
  Size / Rot** (the layer's own placement) right under it, followed by the layer's own
  **Style, Stroke W, Rounded caps, Width and Length** — with layers these controls sit in the
  layer's card, not in Look & place. Look & place then keeps only what acts on the **whole
  Element** (Scale, Move, Rotate, Fit), under a "Whole Element — all layers" label. With a single
  shape everything is in Look & place, as before.
- **Look & place** (was *Appearance*, renamed Oct 4, 2026) — Style **Fill / Stroke / Pattern / Photo**, Width / Length, **Scale, Move X/Y,
  Rotate** and **⤢ Fit to canvas** (one-shot; measures the ink *with* its stroke since Oct 13, 2026 — §3c). Rotate turns the Element about its centre,
  after Width / Length (a stretched shape turns as a whole — the same order as a layer's
  own Rot). **Cut out** (0–95, beside Width / Length — remembered per shape type like them, and
  per layer with layers; prototyped as "Hollow", renamed and inverted by Diego) cuts the middle out
  of the shape and leaves a rim of **even thickness** along its whole outline: 0 is solid, higher
  cuts more away (95 = a thin rim; the rim is 100 − Cut out % of the shape's inradius). Every
  Seed, Freehand and an uploaded SVG alike. It replaces the six shape-own *Outline (hollow)*
  sliders (Triangle, Polygon, Star, Square, Lens, Blob), which scaled the shape toward its
  centre — even only on a triangle or a regular polygon (×1.53 at a lens tip, ×0.73 in a star's
  valley). Those stay hidden for old snapshots and are never converted (the picture would change
  by up to 9 %); the Shape panel's note says so and Reset Element clears them. Such an old
  Element cut out again gets both (its own Outline first, then the even rim) — Reset Element
  first to keep only Cut out. Implementation: `hollowGeometry` (Paper.js, memoised; the inscribed
  circle in plain JS, `inscribedCircle`); prototype measurements in
  `docs/audit-2026-10/FVS-ELEMENT-DUPLICATES.md` §5–7 (the dev page was removed after it shipped by mistake).
- **Irregularity** (Oct 4, 2026 — under Cut out, per shape type, per layer with layers) makes any
  outline irregular, with a **Seed** (same seed, same shape) and two **Modes**: *Corners* — each
  corner gets a seeded offset and the sides between corners stay straight (hand-cut paper; a corner
  is where the outline turns > 35° within ±3 % of its length, sharp or rounded); *Outline* — the
  whole edge ripples, **Waves** = how many ripples run around it. A shape with no corners (Circle,
  Blob) always ripples, so Mode hides there. Amplitude: Irregularity % of the inscribed radius
  (half of it for Outline). Applied before Cut out and Copies (the rim and the copies follow the
  irregular outline); the shape may poke out of its cell, like Scale above 1. It replaces the five
  shape-own Irregularity + Seed pairs (Triangle, Arc, Wedge, Polygon, Star — two different
  behaviours under one name) and Polygon / Star *Angle jitter*; those stay hidden for old snapshots,
  never converted (different formulas), with the Shape-panel note. Blob stays a Seed type with its own Amount
  (Diego, Oct 4, 2026), even though Circle + Irregularity (Outline) can draw a similar shape.
- **Copies** (was *Inner seed*, renamed Oct 4, 2026) — nested copies of the shape. Since the same day
  it is not a section of its own: the **Copies** row sits in Look & place right after Cut out, which drives it
  (with layers, in the layer's card like Cut out). Order there follows the computation: Width, Length,
  Irregularity, Cut out, Copies. Ratio and Anchor show only with Copies > 0. Two behaviours, set by Cut out:
  - **Cut out 0** — the original alternating bands (byte-identical to before). Ratio = each copy's
    size as a % of the previous one; Anchor Bbox centre / Centroid / **Inner centre** (centre of the
    largest inscribed circle — the evenest bands) / Apex (Arc, Wedge).
  - **Cut out > 0** (Diego's choices C, then "A+B") — the copies are the cut-out rim, each one
    **fitted inside the previous copy's hole** (the largest scale at which its whole outline still
    lies in the hole, measured) and shrunk toward the Inner centre, so rings never merge on any
    shape. Ratio reads **Spacing** there: how much of that hole the next copy fills (high = rings
    packed close, low = spaced out). Anchor offers Inner centre / Apex only, and hides when Inner
    centre is the only choice. Before A+B only 6 of 24 Ratio × Cut out pairs gave separate rings —
    the rest only shrank the hole or left fragments.

- **One control per job** (Oct 4, 2026 — `docs/audit-2026-10/FVS-ELEMENT-DUPLICATES.md`).
  The shape sliders that did what Look & place already does are gone: Circle / Polygon / Star
  **Radius** (= Scale), Wedge / Chevron **Squash** (= Length), the per-shape **Rotate** of
  Wedge, Polygon, Star, Square, Chevron, Cross, Lens, Drop and Circle (= Rotate), and
  Blob **Radius** (it never changed the shape — the blob is fitted to the cell). Arc *Start
  angle* and Segment *Angle* stay (they are part of the shape: the arc's start relative to its
  pivot, the bar's direction inside its tiles). Also gone: the Arc and Wedge **Ring** types
  (a full ring is Circle → Interior Ring; Arc's never closed — Sweep stops at 350°), Polygon's
  **Triangle / Square** types (Seeds of their own) and Cross's **X** (a Plus with Rotate 45).
  A control that changes nothing until another one moves is hidden until then (one table,
  `SEED_DEPENDS`: Seed without Irregularity, a gap with one segment, a corner style with no
  corner…). Square's Type now sets Rounding on every preset.
  **Old snapshots**: their inputs still exist, hidden (`#seed-legacy`), so a saved Element
  renders exactly as saved. When one is opened for editing, `foldLegacySeed` moves each value
  into Look & place (single shape) or the layer's own Size / Rot / Length (stack) and resets the
  seed key — only when sampling both pictures says they are the same; anything that would
  change (a shape that refits after rotating, a Stroke whose width would scale with Scale, a
  Squash under a rotation) keeps its old value. Saved Components and Symbols never go through
  this: they draw from their stored seed, unchanged (regression 395/395).
- **Pattern** (Style, Oct 3, 2026 — a test) — the shape filled with **Lines / Crosshatch /
  Dots / Concentric** in its ink, set by **Spacing** (between lines / dots / rings), **Weight**
  (line width or dot diameter) and **Angle** (hidden for Concentric). Real vector paths clipped
  to the shape (no SVG `<pattern>`, no bitmap), so an export stays one ink per path for print.
  The pattern is laid out in the Element's 0–100 box, anchored at its centre: Width / Length
  stretch the shape, not the spacing, and stacked layers' patterns line up. It turns with the
  cell in Component and Symbol (a Checkerboard 0°/90° alternates the line direction). With
  layers, each layer picks its own Style, but the pattern's settings (Pattern / Spacing /
  Weight / Angle) are **one set for the whole Element**, always here in Look & place — never in
  the layer's card. They show whenever any layer uses Pattern (Style or role).
  **Masking tape** (Dec 5, 2026, §6j): two more types, **Rays** and **Contour**, Concentric with a centre, and the tape
  rows **Amplitude · Period · Phase · Irregularity · Seed · Centre x / y**; a layer can keep its **Own pattern**.
- **Photo** (Style, Oct 23, 2026 — Tropism T2, `docs/FVS-TROPISM.md`; O-76) — the shape is a mask and an uploaded
  photo shows through it. **Open photo…** stores it **once** in its own store (`Organica.store('fvs-photo')`, a JPEG of at
  most 1024 px on its longer side, keyed `photo-…`) and sets Style = Photo; the appearance carries only **`photoId`** (+ the
  keys below), and no photo key exists until a photo is chosen — every Element, Component and baseline saved without one is
  byte-identical. **Remove photo** leaves the Element (Style back to Fill); the store keeps the photo (saved work may use it).
  The photo is laid out in the Element's own box (**Cover**, then **Photo size** 100–400 % and **Move X / Y** −50…50), in the
  shape's place without its stretch (a uniform cover of the longer side — Width / Length never distort it), so it turns,
  flips and scales with every cell in Component, Symbol and Figure. **Look**, every one from the Palette (the live inks and
  Paper; a saved Component its own): **Normal** — the photo as it is (raster) · **Tone** — a gradient map, darkest → Ink 1,
  then the other inks in order, lightest → Paper (raster; transparent Paper = transparent) · **Dither** — every dot the
  nearest of the inks + Paper by tone (`Organica.dither.levels`, `shared/core.js` — multi-level Floyd–Steinberg ·
  Atkinson · Bayer 4×4 · Threshold; two levels = the 1-bit dither), **Paper empty**, **Dot size** 0.5–10 in the 0–100 box
  (default 1 = 100 dots across). **Contrast** −100…100 for Tone and Dither. Like the Pattern, one set for the whole Element
  (a layer only picks its Style). **How it draws** (`photoPlan`, engine/04-appearance.js — one processed raster per photo ×
  look × layout × inks, cached, never stored): on screen a short `blob:` URL in an `<image data-ph>` (Dither the same dots,
  pixelated), on a canvas `drawImage`. **Files** (every SVG / PNG / plates / Variants / Figma / Library / Figure export,
  and the Figure board's `<img>` thumbnails) go through `exportablePhotoSVG` → `photoSelfContained`: each photo once in
  `<defs>` and a `<use>` per drawing — Normal / Tone the embedded raster (notice *This export contains a photo (raster) —
  choose Dither for vector plates*), Dither its **vector paths, one per ink** (fill = the ink's hex, so Plates split it).
  A photo still loading draws nothing and redraws when it arrives (`live.onPhotoReady`); Generate's look-alike fold is off
  until it has. Tests: `scripts/test-fvs-photo.sh`. Later: *Across the Component*, Stipple, Bands.
  **SVG files (Oct 24, 2026 — Diego):** *Open photo or SVG…* also takes an SVG (≤ 2 MB). It is stored as its own text
  (`kind: 'svg'` in `fvs-photo`; made safe — no script / foreignObject / `on…` attributes, no `javascript:`, no link, `url()` or `@import` outside the file — given a viewBox and a size of
  1024 on its longer side) plus a data URL that decodes it as an image. In **Normal it stays vector**: the screen shows the
  file itself (`<image preserveAspectRatio="xMidYMid slice">`, sharp at any zoom), and a file gets the SVG once in `<defs>`
  as `<svg id>` with its own ids prefixed, and a `<use width height>` per drawing — no raster notice. Tone and Dither read
  it as an image (Dither is vector anyway).
- **Reset Element** (floatbar, `reset` icon; was *Reset seed shape*) — since Oct 5, 2026 a **total
  reset** (Diego): the Element as FVS opens it — the picker's first shape, every shape's own parameters
  (not only the open one's) and their remembered Look & place, no layers, the default palette (one black
  ink, default colour rule) and a white Paper without texture. Saved Elements, Components and Symbols are
  untouched. **Hold to confirm** (`data-hold`, 1 s, a red ring; tooltip *Reset Element — hold to
  confirm*; a plain click falls back to two clicks). Until Oct 5 it reset only the open shape and its
  look, never the palette or Paper.
- The strip above the frame shows the Element at 0/90/180/270° and each flip. **Click a view**
  to show it on the big canvas (a viewing choice — the Element and later steps are unchanged;
  the Element export exports the view shown; Freehand drawing and Split's cut grid show 0°).
- **Saved Elements** (Oct 3, 2026 — a test). Every view and the big frame carry two hover
  circles: **save** (+ → ✓ once saved, hovering ✓ removes it — the same circle as the Component
  gallery) and **pattern** (save this view if needed and make it the **Paper tile**; pressed when it
  is the current tile). A saved Element keeps its shape in that orientation (rotation / flip baked
  in), its colours and Paper colour (thumbnail) and its tile silhouette; it is not edited, only used or removed.
  They are listed under **Saved Elements** (click = use as the Paper tile).

---

### 3a. Cell shape — Square · Circle · Triangle · Hexagon (Oct 6, 2026) · Rectangle (Oct 26, 2026, §3a′)

The cell the Element is drawn for. In the floatbar, on the Element step and in Component Edit (one setting, shown on both; the Component step until Dec 3, 2026): since Dec 4, 2026 (Diego, as Symbol's Cell fit) **one button** (`#btn-cell-shape`, wide, a chevron) whose face is the picked shape — **Square** by default — and its name (*Cell shape: Triangle*, a Rectangle's ratio included); it opens the five as a second layer above it (`#cell-shape-layer`, `.fvs-flyout--bar`, `data-floatbar-layer`), and a pick closes it (12-shell.js `setCellShapeOpen` / `syncCellShapeFace`, the face following any change of the pressed one); the buttons keep `[data-cell]`, the group `#fb-cell-shape`. **Square** is the original 0–100 box and changes nothing. The others:

- **Element.** The canvas *is* the cell: Paper only inside its outline, transparent outside (big frame, turns strip, SVG/PNG export). The turns strip shows the shape's own turns — Triangle 0/120/240 + Mirror, Hexagon 60° steps + Flip H/V, Circle as Square. **Arc** on a triangle = a 60° slice pivoted on a corner, radius half a side (six close a circle); **Arc truchet** on a hexagon = bands around three alternate corners, centred on the edge midpoints (they run on into any neighbour). Every other shape — built-in, Genesis seed or uploaded SVG — is **fitted whole inside** the cell (Diego, Oct 6, 2026; it was cut to the outline, so a Circle on a triangle became a solid triangle and a seed lost its ends): its box centre on the cell's centre, the largest scale at which every outline point is inside (`fitGeoToCell` — the cells are convex, so it is exact, no search; cached). Measured: 24 shapes × circle / triangle / hexagon, 0 points outside, each whole against its square-cell drawing. No FVS sheet casts a shadow since Oct 8, 2026 (Diego: only the floatbar keeps one — the blurs made pan / zoom / drag slow; `16-cell-shadow.js` deleted). The turns-strip tiles and the Component gallery thumbnails: their **hover / selected / saved** marks follow the cell's (or the grid's) own outline, never a square box — the strip's outline polygon turns `--ink`, a Component thumbnail gets chained 1px `drop-shadow` rings (2 in `--ink` = selected, 3 in `--tool` = saved). Outlines + turns: `Organica.shapes.CELL_SHAPES` (each centred on 50,50 — the triangle's centroid, so it pokes above y 0).
- **Component.** Columns/Rows give way to **Grid shape** (Hexagon · Triangle · Diamond · Square — only what the cell shape can fill; triangles can't make a square) and **Grid size** (1–4, cells along each side). Cell counts at sizes 1–4: triangle cells → Hexagon 6/24/54/96, Triangle 1/4/9/16, Diamond 2/8/18/32; hexagon and circle cells → Hexagon 1/7/19/37, Triangle 1/3/6/10, Diamond and Square 1/4/9/16 (hexagons: stepped edges, offset columns; circles: packed, Square = square packing, Paper in the gaps). The Component canvas is the grid's own outline. Rules: Uniform, Radial (each cell turned towards the centre; on triangles the Arc's pivot corner goes to the nearest corner), Checkerboard (up/down on triangles; a true checkerboard on square-packed circles; on hex-packed cells — every hexagon grid, packed circles — alternating lines of cells, each differing from 4 of its 6 neighbours, since no two-state pattern can do better; by position since Oct 7, 2026 — it was the cell's number, `i % 2`), Random, Exhaustive — every turn a step of the shape's own; the others grey out ("… needs square cells"). **Show grid** (floatbar, Component) draws each cell's outline and, on a cell-shape lattice, the **Grid shape that wraps the cells** as a dashed `--tool` guide — the triangle round three packed circles, the hexagon round seven, the diamond, the square — so the Component reads as one shape, the way it sits in a Symbol grid (`gridWrapper`: the tightest polygon of that shape, per edge the support of every cell point, the orientation of least area; measured on 44 cell × Grid shape × size cases: right side count, no cell outside, every edge touching). The gallery thumbnail grows its viewBox to take it in. Screen only, never exported. Changing Grid shape, Grid size, Columns or Rows after a Generate runs the current rule again on the new grid when the cell count changes (Manual brings back the starter set; §5.1). **Cell size** was removed from the panel (Oct 6, 2026): every view fits the Component to its box, so it changed nothing visible — the output size is set at export (×1/×2/×4, or Print).
- **Symbol.** Fit **Match cell** (floatbar + Cell properties): an Element drawn for a cell shape is laid exactly onto a cell of that shape (centroid, corner to corner, turned to the cell's pose — down triangles, pointy-top hexagons); the cell's own turn snaps to the shape's step. Any other cell falls back to Contain.
- **Cell-shape Components in any Symbol grid** (Oct 6, 2026; replaced the short-lived "Component" grid generator). A Component with a Grid shape set to **Match cell** sits on ONE small-cell lattice shared by every such Component of that cell shape in the Symbol — one small-cell size (the median of their Contain fits, grown by Overlap), its turn snapped to the lattice's symmetry (60°, square packing 90°; no flips), its position snapped so its small cells land on the lattice (origin = the frame centre). So neighbours line up exactly on any grid (Rectangular, Bento, Hexagonal, Voronoi…), lines run on, and Shared cells can tell whose cell is whose. Code: `alignedPlacements` (+ `latticeBasisOf`). Measured: 5 grids × 11 Grid-shape kinds × Overlap 0/40 % × turns — every small cell on the lattice. Arrange → Fit offers Match cell. Gallery tiles 16–23.
- **Component → Blend** (Role section, Oct 6, 2026): **Normal** (default) · **Multiply** — where the cells' inks overlap (raise Scale in Look & place, or the Scale axis), they mix instead of the later covering the earlier; it multiplies with the Paper too. Saved as `entry.blend` only when Multiply (older Components = Normal), and carried into Symbols, Library thumbnails and exports (SVG `mix-blend-mode`, canvas `globalCompositeOperation`; measured PNG = SVG). Container / Mask draw as before.
- **Symbol → Overlap & blend** (its own section, every Symbol grid, Oct 6, 2026; saved with the Symbol as `entry.overlap`, older Symbols open as Paper under / 0). **Overlap** (0–100 %): each cell's content grows past its cell; aligned Components grow their shared lattice instead (they stay aligned). Clip to cell turns off when Overlap goes above 0. **Blend**: **Paper under** (default — every Paper first, all inks on top, as before), **Normal** (each content's Paper right under its own ink; the later one covers), **Multiply** (no Paper; each content multiplies onto the page as one ink — the canvas draws it on its own layer, `inkLayer`, to match the SVG's `mix-blend-mode`), **Shared cells** (needs aligned Components — Match cell + a Grid shape: a small cell two cover is drawn once, by **Drawn by** — Nearest centre · Alternate · First · Last; `shareComponentGridCells`). Code: `symbolLook`, `overlapGrowth`, `syncOverlapSection`. Measured: PNG vs SVG ≤0.1 % of pixels in every Blend.
- **Saved data.** A seed carries `cellShape` only when it isn't square; a Component grid carries `lattice: {shape, rings, outline}` (rings = Grid size). Missing = square — every existing file and the regression baseline are unchanged.
- **Not yet:** layered Elements aren't cut to the cell; Arc truchet's square-only rows still show on a hexagon; Symbol rules still make 90° turns (Match cell rounds them); Element as Paper tile is square-only; the Transform axes label still reads 0/90/180/270°.

### 3a′. Proportions — a Rectangle Element (Oct 23, 2026)

Plan `~/.claude/plans` (Diego, Oct 23, 2026, after uploading the Carhartt logo): an Element can have **its own box** instead of the square — **Proportions** *Cell shape · Drawing* in Look & place, after Length. **Cell shape** (was *Square*, renamed the same day — Diego: *fit it to the cell and stretch it*) brings the box back to the cell's and **stretches** the drawing to fill the cell's bounds (Width / Length from the ink as drawn, Scale 1, centred — square 100 × 100, triangle / hexagon their box; `stretchToCell`; Width / Length now in 0.01 steps); it shows on every cell shape. **Drawing** only on square cells. An upload that is already square is left as drawn (no stretch).
- **The box.** `state.cellAspect` = width / height (1 = square = every Element before), saved on the seed as `cellAspect` only when not square (`withCellShape`, `cellAspectOf`). The geometry is untouched (letterboxed in 0..100); the box is the centred `W × H` with the longer side 100 (`elementBox`), and `cellPolyOf(seed)` gives its outline. *Drawing* measures the ink as drawn (cropped — Width / Length count, Scale / Move don't; `measureElementInk`), sets the box to it and fits the ink to fill it (Fit to canvas); within **2 %** of square it stays Square. Pressing *Drawing* on such a drawing says so — notice *This drawing is already square — 1:1* (Oct 23: the Carhartt mark's press seemed to do nothing).
- **Upload fixes (Oct 23, 2026).** (1) A root sized in % (`width="100%" height="100%"`, as Affinity / Illustrator export) was read by Paper as a square viewport and squashed a non-square viewBox — the Carhartt mark (2130 × 2499, really 0.85 : 1) came in 1 : 1, so *Drawing* said it was square. `svgToTileGeo` now gives the root its viewBox's size first. An Element uploaded before keeps the squashed shape: upload it again. (2) The file's own colours become the Element's inks (`svgToTileGeo` returns `inks`, first seen first; white stays Paper) — the first draws it.
- **Upload.** An SVG whose ink is not square takes *Drawing* by itself (`autoProportions` after `useSvgAsSeed`), notice *Proportions set from the drawing — 1:1.67*. It is the **ink**, not the artboard (Diego): the Carhartt mark is 1 : 1 even though its file is 2130 × 2499 — the artboard's margins don't count.
- **Its symmetry: a half turn.** `rotationStepOf('square')` is **180** while the box isn't square — `rotationSteps` 0 · 180, Turns' defaults 180 / 180, every rule turns by half turns (Step turn, Checkerboard, Lines, Rhythm incl. Connect and the Beat's clicks, Exhaustive); **Radial is unavailable** (*Radial needs square cells — this Element is a rectangle*: its quarter-turn walk would leave the cell). Turns with a free angle still contain the rotated box.
- **Element step.** The canvas, the views (0° · 180° · Flip H · V · H+V) and Show as tile (a `W × H` lattice) draw the box; the joins overlay reads its outline (`polyEdgeOverlaySVG`).
- **Component.** The grid passes `aspect`; `Organica.shapes.resolveGridCells` / `frameDims` scale every cell's width by `min(1, a)` and height by `min(1, 1/a)` while `cellSize` stays the Element's draw size — so the box fills the cell exactly and a grid of the mark meets edge to edge (track weights multiply on top). A hand-made cell's Stretch / Cover / Fixed read the box (`withCellPlace`).
- **Symbol / Figure.** An Element is placed by its box (`placeInBox` natural `{w, h}`) — Contain fills the matching side, Stretch / Cover / Fixed read it; Match cell stays for the square box.
- **Board.** Each Element keeps its own (the other Elements' areas draw with theirs — `onCellShapeOf`). The Element's thumbnail in its Components area is its box alone (`buildSeedPreviewSVG` `crop`, `--el-ar` on `.fvs-board-gallery__el-box`) — a wide wordmark is no longer a thin strip in a white square (Diego, Oct 23). The Drawing ratio is clamped to 1 : 20 … 20 : 1 (was 1 : 5 … 5 : 1).
- Tests: `scripts/test-fvs-aspect.sh` (frame 0.6 : 1, ink to both edges, half turns only, Radial gated, square again). Words decided by Diego the same day (O-75 closed).
- **The Rectangle cell (Oct 26, 2026 — Diego: a fifth cell shape, Portrait or Landscape, a box he chooses; plan
  `~/.claude/plans/dapper-imagining-sonnet.md` Phase 1).** A fifth floatbar button **Rectangle** (`data-cell="rectangle"`,
  icon `fvs-cell-rectangle`, a 2:3 portrait outline; its name carries the box — *Cell shape: Rectangle, 2:3*). It is
  **not** a `CELL_SHAPES` key: square cells + a **chosen** box — `state.cellAspectMode = 'fixed'`, saved on the seed as
  `cellAspectMode: 'fixed'` beside `cellAspect` (absent = the measured box above, so every Element before is unchanged);
  `state.cellKey` is the floatbar's shape (`'rectangle'` or a `CELL_SHAPES` key). Pressed, it takes the last box chosen
  (`state.rectAspect`, **Portrait 2:3** the first time); another shape pressed leaves it (box 1). In Look & place, while
  it is on: **Rectangle** *Portrait · Landscape*, **Proportions** *1:2 · 2:3 · 3:4 · Free* (landscape: *2:1 · 3:2 · 4:3*,
  width first — *Cell shape · Drawing* hidden: Drawing would re-measure the box) and, with Free, **Long side** 1.1 … 4
  (written *1:1.5* / *1.5:1*). A box change **fits the drawing whole** in it (Fit to canvas, now box-aware — Diego);
  Width / Length and an upload never re-measure a Rectangle's box (an upload fits whole in it). Everything else is the
  rectangle above: half turns (Step turn too with Turns off — on a Drawing box too, it turned 90° there by mistake), Radial unavailable, the Component's cells take the box.
  Not yet: a Symbol's modular block for a rectangle Component (`componentSpanOf` reads cols × rows only), the Figure's
  Component level (`componentCellsFromRule` ignores the box), Match cell (square box only).
  **On the board (Oct 26, 2026 — Diego: the sheet takes the Element's box, the Elements below move to make room):** a
  rectangle Element's sheet is its box — the short side as a square's (`--fvs-board-element-w`), the long side × the
  ratio (`--el-kw` / `--el-kh` on `#element-frame` and `.fvs-board-el`, `sheetScaleOf`): Portrait taller, Landscape
  wider. The canvas shows the box alone (`cropSvgToBox`: only the root's size and viewBox change, so the parts, the cut
  grid and the snap guide keep their coordinates); Show as tile and a Freehand being drawn keep the square. When the
  live sheet's height changes, every Element below it moves by as much (`sheetResized`, `seenKh`), New element follows
  the lowest one by its height, and a fresh layout stacks each by its own height. Any rectangle box counts (a Drawing
  box too). The box is a work sheet like the square's — the sheet line and the pile, not a cell's edge — and its Views
  strip stays a square sheet's width (wider, the views would grow over the sheet). Entering a Freehand drawing on a rectangle shows the square while it draws (the board moves
  the Elements below up, then back). Tests: `scripts/test-fvs-rectangle.sh` (25 checks).

### 3b. Divide into parts (Oct 10, 2026 — R1)

An Element can be divided into its **primordial figures** — squares, triangles, rhombi, kites, strips, the shape's own centre — so each piece takes its own colour. The parts **are layers** (§6a): each has its ink, role, place, look and eye, and everything that reads layers (Component, Symbol, Figure, export, plates, *Layer colour variants*) reads them unchanged.

- **Where in the panel** (Diego, Oct 14, 2026): in the **Shape** section, right under the Shape picker and above Split — the **Division** picker, **Parts**, the hint and *One ink per part* · *Make plain layers* (`#parts-block`, shown while the shape can be divided); no section title of its own.
- **Where — on the board** (Oct 11, 2026, Diego: *edit on the board*; was **Element Edit**, a mode entered by a pencil, then a double-click). There is no Edit mode: the Element being edited is edited where it sits. A divided Element shows its parts' outlines (no hint — removed by Diego, Oct 11, 2026); a click on a part picks it (not the Element's group), a drag picks several, ⌘-click adds or removes, Esc drops the pick. Measured before the change: 60 fps pan / zoom with 120 Elements, a panel edit ~32 ms whatever the count (only the edited Element is live). Always shown for the Element being edited (not for a stack of plain layers), at the top of the panel, **Divide into parts**: the **Division** menu — **None** first, every option drawn as a thumbnail of the *current* shape already divided in the Palette's inks (`Organica.selectPicker`, `size: 'preview'`; options that do not fit are left out, their reasons in the hint) · **Parts** (the count, for Squares / Stripes / Log cabin / Centre + ring / Nested triangles / Fan / Rings) · **One ink per part** · **Ungroup** (leaves Edit). Picking a Division divides at once; **None** joins the shape back and remembers the parts' settings for the session (pick the Division again and they return). Outside Edit the part layers stay in the Layers list, in one group (*Star · Centre + tips · 6*).
- **Divisions (R1 — the straight-edged shapes; R2 below adds every other shape).** Square: Halves · Diagonal · Hourglass · Squares *n* · Centre + border · Square in square · Log cabin *n* · Windmill · Stripes *n*. Polygon: Fan · Kites · Centre + ring *n* · Rhombi (even sides) · Centre polygon · Halves · Centre square (8 sides) · Stripes *n*. Triangle: Fan · Nested triangles (depth 1–3) · Kites · Stripes *n*. Star: Centre + tips · Faceted · Kites · Centre fan + tips. At most 64 parts.
- **Live.** The parts stay driven by the shape's own controls: the panel edits the shape they come from (`layers.parts.source`). Change the Star's points 5 → 7 and tips 1–5 keep their colours, tips 6–7 arrive following the cell; turn it back and the parked parts return with their settings (`parts.stash`). A Division that stops fitting (Rhombi on 7 sides) draws the whole shape meanwhile, with the reason in the hint.
- **Exact.** `Organica.shapes.partRegions(kind, frame, method, n)` gives the ideal construction; `partsOf()` (engine/01-geometry.js) cuts each region to the real outline minus the regions before it (Paper.js), and any outward bulge joins the part whose region, pushed out from the centre, covers it — so rounding, curvature, irregularity, Cut out and Copies keep the parts adding up to the shape (regression `parts:*:sum`).
- **Parts on the canvas (in Edit).** Click a part to edit it (its row opens), ⌘ / Ctrl / Shift-click to pick several — the colour chosen for one of them goes to all (*Colour for 3 parts*). On-screen only: exports never carry the hit tags.
- **Ungroup** turns every part into a plain layer with its own fixed outline (a Custom shape, the part's name kept), and leaves Edit.
- **Saved data.** A divided Element is a `stack` seed with `parts: {source, method, count, stash}`; a part layer is `{…layer, part: '<key>', partName, seed: {type:'part'}}`. Older files have no `parts` and draw as before.
- **Every shape (R2, Oct 10, 2026).** Generic cuts for any shape incl. Blob, Freehand and uploads, drawn over the outline's own frame (box centre, farthest point): **Pieces** (the shape's own separate pieces — an Arc's segments, a Segment's dashes, Copies' rings, an upload's islands; an island inside a hole is a piece of its own; overlapping outlines are united first) · **Halves** · **Quarters** · **Fan** *n* · **Rings** *n* · **Squares** *n* · **Stripes** *n*. Shape-specific: Circle — Inscribed square · Inscribed polygon *n* (centre + caps); Cross — Centre + arms · Arm halves · Squares of the arm (4 arms); Lens — Halves along the axis · Petal halves; Chevron — Two arms; Arc — **Fan** and **Bands** about its own pivot (they replace the generic two); Drop — Head + tail (a plain drop). A Division that leaves one part is refused. The greyed options' reasons are said once in the hint.
- **In the Component (R3, Oct 10, 2026).** With a divided Element: **Component Edit** shows a strip under its toolbar — **Part** (the part names; a click on a part inside a cell picks it too) · the inks (*Follow cell colour*, *Ink n*) · **Clear part colour**. Click cells, ⌘ / Ctrl / Shift-click to add more, then a part and an ink: the picked cells take that colour for that part (`cell.partInks {partKey: 'cell' | slot}`, kept by part key so it survives a shape change; in the edit's working copy until *Save as new component*). **Palette → Each part the next ink** (shown while the Element is divided; `colorRule.parts = 'step'`): part *k* of each cell takes the cell's ink + *k* — so a Checkerboard also alternates tips and centres. A cell's own part colour wins over the step. Both reach every drawing and export (SVG / PNG / plates) and saved Components keep them (their own palette and rule, `entryItemInk`).


### 3c. Units, Show as tile, Snap (Oct 13, 2026 — `1e715bb`, revised `3b5b783`)

Diego: *debug the Element's units — where a figure in the Element can meet or snap to another, for grids, patterns and tiles.* The Element's 0–100 box maps 1:1 onto a cell; this makes that box visible and measurable.

- **Fit to canvas measures the ink as it paints.** `measureElementInk(geo, appearance)` (`fvs/js/05-render-component.js`) draws the Element off-screen at 100 × 100 px and samples the path under its own matrix, stroke included (each point carries the stroke's half width × `normScale` × the stretch), exact on unturned and quarter-turned paths — `getBBox()` left the stroke out and was loose under a rotation. Fit **floors** Scale to the slider's step (0.001) and keeps Move to 0.1, so a fitted shape touches the cell edge and never passes it. Before: a fitted stroked Arc / Blob / Star overflowed by up to 6.5 units, a turned circle stopped short.
- **Readout units — rolled back** (`3b5b783`, Diego, Oct 13: *the new units are not good, roll back*). The `data-unit` / `data-unit-before` readouts, their CSS and the panel readout min-width are gone; the labels are as before `1e715bb` (*Small %* · *Medium %* · *Large %*, the Move titles *100 is a full cell width*). Kept from `1e715bb`: Move / a layer's X · Y step 0.1 and Scale step 0.001 (so Fit to canvas and Snap land exactly), and Padding's `title` saying it is a **total** (*40% leaves 20% on each side*) — that slider is gone since `05fa0ae` (Padding as Figma has it, see §6 Cell properties).
- **View group** — first in the Element's floatbar actions (`#fb-element-actions`), as Component's view toggles: **Show as tile** (**single view only** since `02ba922`, Diego, Oct 13: *only in the single view* — on the Element board the button and its layer are `hidden` and the board draws the plain Element; `elementTileOn()` = the stored `tile` **and** `.tier-view[data-tier="element"].is-single`; and Snap too since the next commit — Diego: *anche snap solo nell'edit di element*: the whole View group and its separator are hidden on the board, and a drag on the board never snaps) (`fvs-tile`, `aria-pressed`) with its **second layer** above it (Diego, Oct 13, 2026, O-70 d — the chevron + popover removed): while the tile view is on, `#element-tile-flyout` (the Anchor flyout's `.fvs-flyout`, 3 columns, `data-open` set by `syncElementViewUI`; a persistent layer, not a dropdown) holds six icon pads (`.fvs-flyout__tool--icon`, `aria-pressed` + `data-on`) — row 1 **Layout** *Grid · Brick · Half-drop* (`fvs-tile-grid` / `fvs-tile-brick` / `fvs-tile-halfdrop`), row 2 **Turn** *None · Alternate · Quarter* (`fvs-turn-none` / `fvs-turn-alternate` / `fvs-turn-quarter`), named *Layout: Grid* … *Turn: Quarter*; picking one no longer turns the view on (the layer only exists while it is on); the pads follow the floatbar's icon rules (`02ba922`, Diego: *check icon library and DS rules for icons* · *way more space between them*) — `--ink` glyph at 0.6 at rest, 1 on hover / focus / picked, the picked pad the pressed toggle's `--pane-thumb` wash (no longer `--tool` with an inverted glyph), each pad the bar's slot (`--space-8`), `--space-3` between and around; a disabled pad fades its glyph to 0.21 as the floatbar's `aria-disabled` · **Snap** (`fvs-snap`, `aria-pressed`, **off by default** since `3b5b783` — Diego: *snap is ok but must be optional*).
- **Component Edit has its own Show as tile** (Oct 26, 2026, §5.1a): the same word, icon and view for the edited Component
  and its Tile — in memory only (not kept per browser, unlike the Element's).
- **Show as tile** draws the Element with its neighbours on the −50…150 view, in the Paper tile's own lattice (`tileAt` in `engine/04-appearance.js`, one rule shared with `elementTileLayout`): neighbours at the guides' ghost opacity, the centre box dashed, edge midpoints and corners as faint dots, and a solid **tick** where the ink meets an edge (`edgeContacts`, `engine/05-render-component.js`) — the joins. **Every cell shape** (`3b5b783`, Diego: *tile them*): a Circle / Triangle / Hexagon cell tiles in its **own lattice** as the Component lays it out (`cellLatticeCells` at one cell = the 0–100 box), each neighbour turned to its cell's pose; the cell's outline dashed, its corners and edge midpoints dotted, a tick where the ink meets an edge (`polyEdgeContacts` / `polyEdgeOverlaySVG`). **Layout / Turn stay square-only**: on those cells the six pads are `aria-disabled` (at the guides' ghost opacity, `--fvs-ghost-opacity`, now on `:root` in `fvs/fvs.css`), each named with the reason, e.g. *Layout: Grid — needs square cells*; the toggle itself stays enabled. Screen only, never exported (export hashes unchanged).
- **Snap** — while **Move X / Y** or a layer's **X / Y** is *dragged*, the ink's edges, centre and tips (`snapCandidates`) catch the box's 0 · 50 · 100 and the other layers' edges and centres (`snapAxis`, pure, `engine/01-geometry.js`) within **4 px of slider travel** (≥ 1 box unit); a solid guide (`.fvs-snap-guide`) shows the caught line until release. ⌘ / Ctrl held = no snap; arrow keys and a typed value never snap. Works for a layer under a quarter-turned Element (k = ±Scale).
- **Kept per browser**: `localStorage['organica.fvs.element-view']` = `{ tile, layout, turn, snap }` (default `snap: false` since `3b5b783`) (a view aid — not the Element, not synced, not exported; `docs/SHARED-LIBRARY.md` §4).
- **Test**: `scripts/test-fvs-element-units.sh` (35 checks since `05fa0ae` — single view only, the Padding maths and panel; 26 at `3b5b783` — the 3 new: the hexagon / triangle / circle lattices; Fit on 7 shapes × the three fit policies, the tile view, the joins of a quarter arc / arc truchet, Brick, export unchanged, the snap helper, real drags incl. ⌘ / keyboard / the toggle / a layer under a 90° Element; light + dark; `--shots DIR` for pictures).
- **Open** (ledger O-70): the stroke is centred on the outline, so a stroked Element's ink reaches `strokeW · normScale / 2` past its box and neighbours overlap unless the Component's **Clip to cell** is on (Diego tests it himself); the words are **answered** (O-70 b, Oct 13: *Show as tile*, *Snap* kept); Padding is **built** as Figma has it (O-70 f, `05fa0ae` — §6 Cell properties). **Found** (O-71): `polygonCellTurn` (`engine/01-geometry.js:119`) rounds 59.9999 up to 60 on 6 of 25 hexagon lattice cells, so the Component turns those cells' content by 60°; the tile view folds it back into [0, step), the Component draws as before (fixing it changes exports).

---

## 4. Palette and colour rules

- **A TuneSutra palette, whole** (Nov 20, 2026 — Diego; ledger §2): the ▦ menu lists TuneSutra's **Saved**, then
  **Starred** palettes (not the other Elements' any more); a palette's name takes it whole — its inks and each ink's
  **Gradient + Shadow** (`state.inkShades`, hex → an `Organica.shading` definition; empty = flat, the markup of before).
  Every filled shape of a shaded ink draws the definition's plates **in a box, clipped to the shape**, over its flat fill
  (`engine/05-render-component.js` `inkShade` / `shadeOverlaySVG` / `shadeOverlayCanvas`; the box by Paper.js, cached) —
  each plate a `fill="#hex"` path, so plates and recolouring keep working; Soft and a smooth blend are one SVG gradient.
  The light turns with the mark — a turned cell turns its shadow (Diego, Nov 20, 2026: *Turns with the cell*). A chip shows its shading; opening a chip's picker
  makes it the one the **Gradient · Shadow** sections under the Palette edit (`#fvs-shade`, `Organica.shadeEditor`);
  a colour edited keeps its shading (`withColour`). **Save as palette…** writes a NEW TuneSutra palette
  (*‹name› · Flexible Visual System*), never the original. The shading is saved with the Element's Palette (`shades`),
  saved Elements, Components and Symbols (`inkShades`, in `entryVersionKey` only when present); a Symbol cell holding a
  saved Element copies it (`ownShades`), a cell holding a Component reads its entry's — each entry's shading is tied to
  its colour list (`registerEntryShades`), so every renderer drawing with an entry's colours draws its shading too.
  **The box — Element › Layers › Light** (Diego, Nov 20, 2026): **Whole element** (default, no key saved) lays every
  layer and every part of a divided shape out in the Element's own box (`geo.d`, the placed union) — one light across
  the Element; **Each layer** (`state.layers.light = 'layer'`, in the seed as `light`) gives each layer its own box
  (`stackShadeBox`). The row shows with 2+ layers and a shaded colour. A single shape uses its own box.
  **The editor follows the layer** (Nov 21, 2026): selecting a layer, or giving the selected layer another ink, opens
  its ink in the Gradient + Shadow (`paletteFollowLayer` → `paletteKit.setActive`); a layer on the cell colour opens
  `colorAt(0)`. Before, the editor stayed on the chip last opened, so an edit landed on another layer's colour.
  **Wash over** (Nov 21, 2026 — Diego: *decidere se questo effetto wash … può essere applicato ad un elemento o
  componente intero*): *Each shape* — every cell its own wash, turning with the cell; *All the shapes* — ONE wash over
  the whole Component frame, each cell cutting its piece. While a Component draws, `live.washSheet` holds the frame
  (`{ w, h, m }` on canvas — Component → canvas; `{ w, h, cell }` in SVG — the cell's matrix): the shape's box goes to
  Component space, its plates are laid out there and drawn back through the inverse (`washAcross`, 05-render-component).
  In the Element (and a Symbol's own drawing) a wash is the shape's own — with Light › Whole element one wash across the
  Element. Colour by / Mix as in DESIGN-SYSTEM §5h. Test `scripts/test-wash-by.mjs`.
  **The shadow outside the shape — Shadow › Place** (Nov 22, 2026 — Diego: *Shadow non sono interne ma anche esterne*;
  test page `explorations/cast-shadow/`, local): **Inside** (default, no key saved) · **Outside** · **Both**. Outside, the
  Shadow's own texture and inks fall away from the light (`Organica.shading` CAST: `castPlates` / `castSVG` /
  `castCanvas`): the shape swept by **Reach** (% of its shading box's diagonal), fading along the light from the
  outline, never under the shape; no fill of the colour, the Paper shows through. Drawn in the shape's own frame — the
  light turns with the cell, as inside (Diego chose *Turns with the cell*). **Falls on** *The paper* (every cast before
  any shape — in a stack before the first layer, in a Component / Symbol before any cell) · *The shapes below* (each
  cast right before its own shape or layer, over what was drawn earlier). **Cell edge** (Component, Symbol, Figure):
  *Spill over* (no clip, whatever Clip to cell says) · *Cut at the cell* (clipped to the shape's own cell — a
  Component's cell, or the Element's in a Symbol cell). The Element's own canvas is its cell. Saved on the definition
  (`place` · `reach` · `fall` · `edge`, kept by `normalize` only when valid), so it travels with the palette; other
  tools draw a definition's inside shadow as before. `live.castPass` says what a paint call draws (null = all in place,
  `{ fall, edge }` = one pass's casts only, `'none'` = shapes only): `drawItemsPlain` / `buildComponentSVGBody` and the
  Symbol's SVG + canvas run the passes (`castKinds` / `castKindsAll`). Plates need nothing new: a cast is `fill="#hex"`
  paths of the Halftone and Core inks. Test `scripts/test-shading-cast.mjs`.
  **Colourways** (Recolour, the Figure's Palette node) keep the shading by place — colour n takes colour n's,
  moved onto its own colour (`shadesFollow`, in `withComponentColours` and a Symbol cell's colourway).
  **Arriving whole**: a saved palette's house Shading (`pal.shading`) goes on every colour without its own; a starred
  one arrives flat with its base set (`set`: Soft, Speckle). The editor (shared, with TuneSutra) has the **stop bar**
  and, above them, a section **Effects** with the switch **Same on every colour** (Dec 3, 2026 — was the button *Use on every colour*): on = this colour's Gradient + Shadow on all, each recalculated for its own colour (hand-picked stops and Halftone / Core inks alike, `Organica.shading.followColour`) — the palette's own colours in it (a Wash's stops) stay as they are, and a colour added while on takes the shared Effects at once, and every later edit copied to all while on; off = the shading goes back to what it was before on (one Undo step); kept by the palette kit for the session, off by default.
  **Plates**: every shadow ink is a plate of its own after the Palette's (`plateInks`), a Soft gradient's stops go on
  their inks' plates at their opacity (`plateSVG`); the Figure's plates read gradient stops too (`inksOf`).
  Test: `scripts/test-fvs-palette-shading.mjs` (suite `palette-shading`).
- **Ink** — 1 to 9 colours (RMX chips; 9 since Nov 20, 2026); **Paper** is the ground for every
  gallery thumbnail, PNG and SVG. The **checkerboard button** next to Paper makes it
  **transparent** everywhere (every step, thumbnail, saved Component/Symbol and export):
  SVG gets `fill="none"`, PNG keeps the alpha, and the previews show a checkerboard behind.
  Click it again (or pick a colour) to get the previous Paper colour back.
- **Paper › Pattern = Photo** (Oct 24, 2026 — Diego; design-system CONSULT the same day): a photo or an SVG **covers the whole
  canvas** of every step, under everything, with the Element Photo's controls (`#ground-photo-block`: Open photo or SVG… ·
  Replace · Remove, Look Normal · Tone · Dither, Algorithm, Dot size, Contrast, Photo size, Move X / Y — Ink, Spacing, Weight
  and Angle hide). The photo plan is made for the canvas's proportion (`photoPlan(g, w / h)`). Saved in the appearance's
  `ground` like every Paper pattern (`patType: 'photo'` + the photo keys, the id only). **Show in Symbol cells** (switch,
  off by default — `photoCells`): a saved Component / Element placed in a Symbol cell draws its Paper photo there only when
  on (`paperPatternSVG(w, h, nested)`); the Symbol's own Paper always draws. A cell's own Paper the same colour as the Symbol's is not painted
  while the Symbol has a Paper pattern (Oct 27, 2026 — Diego: *su symbol ho provato a cambiare il pattern ma non lo
  visualizza*: 36 Components each painted their opaque Paper over it; `hidesPattern`, engine/09-symbol-render.js, SVG and
  canvas); a different Paper, an Overlap look (Normal / Multiply) and a Symbol with no pattern draw as before.
- **Paper = colour + texture** (Oct 3, 2026 — a test). The **Pattern** icon at the end of the
  Paper row switches a texture on over the Paper colour: **Pattern** (Lines / Crosshatch /
  Dots / Concentric), **Ink** (a palette ink), **Spacing / Weight / Angle**, opening right under
  the row; click it again for plain Paper. It always covers the **whole canvas** in every step —
  the Element preview and its strip, the Component, the Symbol frame — under everything else.
  Spacing is in 1/100 of the canvas's short side, so the same settings look alike at every
  size. Saved with the appearance: a saved Component keeps its own Paper + texture, also inside
  Symbol cells (in its saved inks). Not covered yet: the bleed strip of a Print export (plain
  Paper colour) and the Figure tab. The icon is the shared Palette's opt-in `opts.pattern`.
  **Gradient** — the Paper's own layer (Dec 6, 2026, O-141…O-146; a Pattern type from Dec 5): the **Gradient** icon on
  the Paper row (swatch · Pick from a palette · Gradient · Pattern · Transparent; the row has no hex field, the picker
  shows it) opens its block under the row — the shared gradient editor's Gradient part (`Organica.shadeEditor`,
  `parts:['gradient']`, no Flat): **Type** Linear · Radial, **Angle**, the **Stops** bar (any colour or transparent, up to
  8, drag / click to add / Delete), **Reverse**, **Space evenly**; Radial adds the Paper's own **Radius** and **Centre x /
  y**. The **Paper colour is one of the stops** (a click on it opens the Paper's picker; a new gradient = the Paper → the
  first ink that is not the Paper). Drawn **under the Pattern** (`ground.grad`; `patType:'none'` when only the gradient is
  on), SVG and canvas; the holes a Pattern layer or a Tape layer cuts show it. **Transparent** paper disables the button
  (its state kept). Plates: a stop that is an ink on its plate, a stop in the Paper colour clear. A Paper saved with
  *Pattern › Gradient* opens as the Gradient layer, drawn as before (`paperLayers`; its colour stop binds to the Paper at
  the next edit).
  **Pattern = Element (tile)**: a shape repeated as the texture in ONE ink — **Tile** (a thumbnail
  dropdown: the Current Element, a Saved Element, or a Genesis seed — the 13 Base Seeds plus this
  browser's Genesis library, each turned into one filled outline), **Layout** (Grid / Brick /
  Half-drop), **Turn** (None / Alternate 0°·180° / Quarter pinwheel), **Size** (% of the spacing),
  Spacing, Angle. Weight hides: the tile uses the Element's Fill, or its Stroke. At most 2,500
  tiles per canvas (the spacing is raised, with a note). SVG: one `<path>` in `<defs>` and **one `<pattern>`** —
  a 2 × 2 block of tiles with its neighbours (16 `<use>`), on the same lattice (origin at the canvas centre, turned by
  Angle), repeated by the browser (Oct 26, 2026 — Diego: *le performance … pessime*; it was one `<use>` per tile, up to
  2,500 per drawing in every thumbnail, Component and Symbol: 102 thumbnails at Spacing 4 = 200,000 nodes; a Gap drag
  went from 8–11 s to 0.3 s). Same tiles, no tile moved (`scripts/test-fvs-paper-tile.sh`); edges a little darker
  (the pattern's own antialiasing). The canvas still paints each tile. A saved Component / Symbol keeps a **snapshot** of the tile; the live Paper follows the
  Element.
- **Colour by** decides which ink each cell gets: **Element's colours** (Oct 15, 2026 — every cell
  exactly as the Element step draws it, palette slot 0, no **Start at**; the default of a new
  Element's Palette; a saved Element placed in a Symbol draws in its own palette, Paper and texture under it, as under
  Palette in order — fixed Oct 26, 2026, it took the live first ink and lost its Paper), **Palette in order** (was *Element's own colours*, `own` — the default of
  anything saved before Oct 15, 2026: a saved Element placed in a Symbol draws in its own palette, §7;
  every other cell, Component cells included, by cell order), By cell order,
  Checkerboard, By row, By column, Diagonal bands, By quadrant; **Start at** picks the leading
  colour. *By quadrant* splits the grid at its middle — on a grid with an odd
  number of columns or rows the middle line runs through a cell, which joins the
  second half (the panel flags this).
- All colours are stored as lower-case 6-digit hex (`hexKey()` folds `#ABC` and
  case), because recolouring, plates and the paper strip work on the finished
  SVG by string.

---

## 5. Component — how Components are made and generated

*Checked against the code on Oct 13, 2026. This section is the reference for the Components (the
Component step until Dec 3, 2026, now part of the Element step — §2); the other sections it points to keep their detail.*

**Where the controls sit since Dec 3, 2026** (Element and Component one step). On the Element step the panel shows
**either** the **Element's sections** (Layers, Shape, Look & place) **or the Component's**: **Grid** (5.1), **Rule** (5.3),
**Transform axes** (5.2) and **Colourways** (5.4) — **contextual since Dec 4, 2026** (Diego: *quando seleziono element
voglio vedere la floatbar di element e la colonna destra di element, lo stesso per component*; ledger §2 2026-12-04):
`live.stepFocus`, the last thing pressed or focused on the board, picks the `.tier-block` (`.active`) and the floatbar's
groups (`syncStepFocus`, `12-shell.js`). The **Element** focus = its sheet or its Views (`el-` / `vw-` sheets); the
**Component** focus = anything in its *Generated components* area — a candidate, the label, the empty note (so an
Element with no Components yet still reaches its Rule); a press on the empty board keeps the last focus (`focusOf`,
`18-step-boards.js`). **Generate components** moves the focus to the Components; **New element** and **Clear board**
to the Element. Element focus: the View and **Element** groups (Reset Element, Upload SVG), no Show grid; Component
focus: Show grid, no Element groups. Always shown: **Board**, **Cell shape**, **Generate components**, the
**Palette** (Gradient, Shadow). A **state line** first in the panel (`#element-focus-state-section` /
`#element-focus-state`, `.panel-note`, `role=status`, set only when it changes) names the focus in the board's own
labels: *‹name›* or *‹name› · Generated components*; it follows a rename. The panel keeps its scroll per focus; a
keyboard focus left on a control that hides goes to the Element board's stage. Component Edit and the other steps
keep their own panel (the line hidden). Until Dec 4 both blocks showed, one under the other. Palette, Gradient and
Shadow were already shared. **Shadow › Cell edge** shows in both focuses (it acts where cells meet — `buildPalette`
`cast.edge`, `00-core.js`; O-123). **Component Edit** keeps its own
sections (`.ce-only`, Grid / Tile / Cell properties, *Edit shape…*) and its own Clear board and Undo. The floatbar on
the Element step (Dec 4, 2026, O-125 — as the Symbol step's): first the **Board** group (`#fb-element-board`,
`role=group` *Board*, Element step only — `setTier`): **New element** (`#btn-element-new`, `plus`; from the single
view it returns to the board first) · **Save all components to library** · **Undo** (⌘Z) · **Clear board** (hold to
confirm); then the Cell shape group; the Element's actions (View, Tile layout and turn, Snap) and the **Element**
group (`role=group` *Element*: Reset Element, Upload SVG); then the Component group (**Generate components**, Show
grid, Clip to cell, Show guides) — the Element's groups with the Element in focus, Show grid with the Components
(above). Until Dec 4, 2026 Clear board, Save all and Undo sat among the Element's actions and
New element was a sheet on the board (§13). **Export** follows the last thing pressed or focused on the
board — the Element, or one of its Components (`live.stepFocus`, `exportsComponent()` in
`engine/15-export-library-view.js`, the one rule for Export and `tierSVG()`); back from Component Edit the edited
Component keeps the focus (`setTier('element', {focus: 'component'})`); a recipe saved with a Component in focus
records `tier: 'component'`.

A **Component** is the small building block: one Element placed in every cell of a small grid,
each cell with its own **state** — rotation, flip H / V, scale (+ optional per-cell content and
part colours). A Component is made of three things: **the Element** (§3, with its layers, parts and
colour groups), **the grid** (5.1), and **a rule** that decides each cell's state (5.3). Colour
comes from the edited Element's Palette (§4) and, optionally, from **layer colour variants** (5.4).

### 5.1 The grid

- **Square cells** (the default cell shape): **Columns × Rows**, each **1–4** (square or
  rectangular — 2×3, 4×1…), **Gap** −80–40 (below 0 the cells come closer than the Element — §5.1a, Oct 26, 2026), **Clip to cell** (each cell cut to its own frame —
  `cellcut-*` clipPaths / a canvas clip; saved as `clip: true`, kept with the Element's Generated
  components). *Cell size* is hidden (every view fits the Component; the output size is set at export).
  Larger and irregular grids live in the Symbol (§6). A rectangular Component sits letterboxed in its
  square frame in the board / export; inside a Symbol it is placed by its own tight box and takes a
  block of cells (§7, *Rectangular Components take their block*).
- **Circle / Triangle / Hexagon cells** (the cell shape of the edited Element, floatbar, §3a):
  Columns / Rows give way to **Grid shape** (only what the cell can fill) and **Grid size** 1–4.
- **1×1** = one Element on its own (the way to put a single shape in a Symbol); the pattern rules
  grey out there — use Exhaustive for its turns / flips.
- **Legacy**: a Component saved on an imported Loom grid (before Sep 2026) still renders exactly
  as saved, with a hint; picking columns × rows replaces it. New Components never use a Loom grid
  (`getGrid`, engine/03-rules.js).
- **A clicked Component shows its rule** (Oct 27, 2026 — Diego: *the panel shows the wrong Rule*): the Rule section takes
  the rule that made it (`showComponentRule`); a Component of an Exhaustive / Random run shows that run's rule, one made by
  hand leaves the Rule as it is. A Rule changed and not run still only acts at the next Generate.
- **Changing the grid** after a Generate: if the **cell count** changes, the candidates that no
  longer fit are dropped and, when none is left, the current rule runs again on the new grid (Manual
  brings back the starter set); a change that keeps the count (2×3 → 3×2) keeps the candidates
  (`05-render-component.js`, grid invalidation).

### 5.1a Tile — Elements that overlap their neighbours (Oct 26, 2026)

Diego (Oct 26, 2026): *nella creazione dei component … ogni element e component vive solo nella propria cella e
griglia … come un element … si possa anche sovrapporre (senza alterare le forme) ad altri element … pattern e tiles
più interessanti*. Plan `~/.claude/plans/dapper-imagining-sonnet.md` Phase 2; design-system CONSULT the same day. A
section **Tile** after Transform axes (square cells only — hidden on a lattice and on a legacy Loom grid):
- **Layout** *Grid · Brick · Half-drop · Alternate* (the Paper's words + Alternate): which cells move — every other row,
  every other column, every other cell (a checkerboard). Choosing one presets **Offset X / Y** (% of the distance from one cell to the next — the cell plus the Gap, −50…50; it was % of the cell until Oct 27, 2026, so with a Gap below 0 Brick moved a row 0.84 of a step, not half — gallery tile 31):
  Brick 50 / 0, Half-drop 0 / 50, Alternate 25 / 25. Offset and On top show only when cells move.
- **On top** *Reading order · The moved cells · The other cells* — where cells overlap, which covers which; a group on
  top covers **the whole cell** below (every layer — Diego: *sì, la cella intera*), so a Component drawn layer by layer
  (Oct 12) draws cell by cell while On top is not Reading order (`layerPasses`).
- **Tile seamlessly** — the Component is one period: its frame is `cols × (cell + gap)` (`frameDims` with
  `overlap.wrap`) and what leaves an edge comes back on the opposite one (a copy one period over, the drawing cut at
  the frame). With Brick / Half-drop and an odd number of rows / columns the edge shows a seam — left so (Diego).
- **Gap below 0** (Grid, −80 … 40) brings the cells closer than the Element: neighbours overlap, the shapes unchanged.
  It stops a unit short of the cell's short side (`getGrid`), so at a small Cell size the cells never pass each other.
  An Offset moves the cell itself: Clip to cell and Component Edit's hit box follow it (`ox / oy`).
- **Engine.** The grid carries `overlap = { by: 'rows' | 'cols' | 'checker', x, y, top, wrap }` (`tileOverlap`,
  engine/03-rules.js) — **absent at the defaults** (Grid, seamless off), so every grid and saved Component before is
  unchanged (regression 619/619). `buildComponentItems` keeps every item in its cell's place (colours, Component Edit and
  the Symbol read them by index): it adds the class `oc`, the offset in `dx / dy` and `ov`; `drawOrder(items)`
  (engine/04-appearance.js) gives what is drawn — the order On top asks for and the copies — in the Component's SVG
  (`wrapcut-*` clip), its canvas, and a Symbol's nested Component (`nwrap-*` clip at its frame) — not a Symbol cell
  placed as a block (a region) or on the shared lattice (Match cell): those keep the reading order, no copies.
- **It belongs to one Component, and is set in Component Edit** (Diego, Oct 26, 2026: *Tiles deve solo funzionare sul
  componente selezionato e non su tutti*, then *il tile dovrebbe funzionare come quello dell'element … le spostiamo
  nell'edit del component, con una preview*): `comp.tile` (the `overlap` above), read by `gridOf(comp)` — never by
  `getGrid()`. The section shows **only in Component Edit** (square cells), on the edit's grid
  (`state.componentEditGrid.overlap`): like every Edit change, **Back to board** drops it and **Save as new component**
  keeps it on the new Component; each gesture is one Edit undo step (a slider drag is one). **Show as tile** in Edit's
  floatbar View group (the Element's icon and word) draws the Component with its 8 repeats faded around it, one period
  over (`.fvs-tile-ghost` `<use>` copies on the view's Paper; the view is the frame and half of each neighbour); the
  cells stay pickable, the guides wait until it is off; a view aid, never exported (`rt.ceTileView`). A new Component
  starts at Grid; a saved Component carries its Tile (its grid's `overlap`) and brings it back when opened; it survives
  a reload. Gap stays the step's (every Component) — and is in Edit's Grid too (Diego, Oct 26, 2026), beside the
  preview: the board's slider moves with it, the edit's grid takes it, Back to board keeps it. The section is
  `.no-gen-sig` (no Generate dot).
- **Per cell, in Component Edit (Phase 3, Oct 26, 2026).** In Cell properties, after Scale: **Move X / Y** (−100 … 100 %
  of the cell; the cell itself moves, as an Offset does — its clip and hit box with it) and **Bring forward · Send
  backward** (⌥↑ / ⌥↓): the picked cells one step over / under every other cell (several keep their order among
  themselves, as in Figma). A cell's own order (`z`) **always wins**
  over On top, which orders the cells of the same order (Diego); the hit box drawn on top takes the click. The cell keys
  `moveX` / `moveY` / `z` (0 = absent) count in a Component's key; each change is one undo step. Square cells only, and
  not on empty cells.
- **Interlace** (was *Weave* — renamed by Diego, Oct 27, 2026; the saved value stays `weave`) (Phase 5, Oct 26–27, 2026 — first on `explorations/tropism/`): a fourth **On top**, on Grid too (On top
  shows on every Layout; *The moved cells / The other cells* only when cells move). Every pair of neighbours has one on
  top, alternating round each cell (`weaveAbove`): on Grid / Alternate across a row the left one on even column + row,
  down a column the upper one on odd, and the four diagonals alternate too — on an even column the upper-right and
  lower-left over the cell (Oct 27, 2026: by the column alone, an odd-column cell was under all four, two cuts 15° apart
  left a chip — gallery tile 30); on Brick / Half-drop (`ov.hex`) the six neighbours by direction, in 60° sectors centred
  on the row / column, three over and three under (a triaxial weave; any neighbour that reaches the cell counts, not only
  the next column — Oct 27, 2026, gallery tile 31: read as a square lattice, a moved ring lay over every neighbour). So
  each cell passes over one neighbour and under the next, which no drawing order can do. Where rings overlap so much that
  three meet near one point, a short piece of a ring still shows between two crossings (a strand peeking out): a pair-level
  over / under cannot avoid it there (tried and dropped: per crossing — fragmented, straight cuts, 2–4× the file; a closing
  of the mask — it also fills a shape's own narrow gaps). Each cell is cut by a `<mask>` of the neighbours over it (`weaveCovers`: one column / row
  away and close enough to touch; a copy one period over counts as the column beyond the edge), its shape unchanged.
  **Crossing gap** (0–10 % of a cell, shown with Interlace, 2 by default; *Margin* is the Canvas's) leaves Paper round the cell on top — the silhouettes
  grown by an `feMorphology` dilate in the Component's units (each silhouette black by its alpha, so a pattern or a photo
  covers by its shape; ids dropped); saved as `overlap.margin` (0 kept). SVG only: the canvas twin and a Symbol's nested
  Component keep the reading order — On top's `title` says so. 8 × 8 with Show as tile: 100 masks, ~27 ms.
- **Plates knock out what is covered** (Phase 4, Oct 26, 2026): `plateSVG` turns the drawing into a mask — ink i white,
  every other paint (the other inks, a nested Paper) black, in the drawing's order — over one black rect, so where a
  cell (or a Weave neighbour) covers ink i, plate i does not print it, as on screen. **Multiply** (overprint), a
  raster photo, and a drawing where no cell reaches into another (no `data-fvs-overlap` mark) keep the plain plate —
  every plate before is unchanged (regression 619/619). A `<mask>` / `<clipPath>` already in the drawing is kept as it is.
- Not yet: the rule's own classes as a Layout (Diego: later). Tests: `scripts/test-fvs-tile.sh`.
- **Pattern tests in the gallery** (Oct 27, 2026 — Diego: *test di generazioni di patterns usando tile … salvali nella
  galleria*, then *rifai i pattern usando solo i 5 component presenti ora e la palette usata ora*): tiles 25–36, on Diego's five
  Components (Mirror 08:20:40 / 41 / 42, Radial 08:20:44 / 46) and palette, each Tile saved as new and placed in every cell
  of a 6 × 6 Symbol (`scripts/gallery-fvs-tile-patterns.mjs`; the rectangular generator took 5–8 tracks then). The Symbol
  equals the Component repeated (0 % of pixels) in every case. **Fixed the same day** (Diego: *fai funzionare Interlace
  dentro il Symbol e togli le linee sottili*): a nested Component weaves in the Symbol as on its step (`nweave-*` masks in
  its own units, each written once and shared by every cell holding the same Component — 914 → 229 KB on a 6 × 6), the
  PNG of a woven Component or Symbol is drawn from its SVG (`svgWeaves` / `downloadSVGAsPNG`, fvs/js/05-render-component.js;
  the canvas twin still draws reading order — thumbnails, print PNG), and the seamless cut (`nwrap-*`) reaches half a
  Symbol pixel past the frame, so neighbouring cells overlap by their own continuation instead of leaving a hairline of
  Paper. Still: a faint seam where two shapes meet edge to edge inside a Component. Found, not fixed: **Tile seamlessly** at Gap 0 triples a Symbol's file (61 → 189 KB: every
  nested Component carries its wrap copies, even when nothing crosses an edge); a **Crossing gap** wider than the stroke
  breaks a ring apart; **Arc** in Stroke strokes the closed quarter pie; a non-square Component in a Symbol is placed as a
  block and loses its seamless copies. Fixed the same day: Interlace on Brick and on the Grid's diagonals, the Offset in steps.

### 5.2 The axes (Transform axes)

**Turns on Checkerboard and Step turn (Oct 22, 2026, Diego: *in checkerboard anyway turns should be visible · lo stesso in step turn*):** the Turns row shows on both; **off** = the cell shape's own turns, as before; **on** = Up to / Every **replace** them (`TURNS_REPLACE`, `withTurnsReplace`, `stepTurnSpace`): Checkerboard draws its poses from 0 … Up to by Every (Every 45° → 8 turns, 56 boards on a 2×2), Step turn takes Every as the step between neighbouring cells and 0 … Up to as its starts (Every 45° → 16). Neither becomes *Custom*. **Radial too** (Diego, Oct 22: *in Radial, bring back turns*): on = its starts are 0 … Up to by Every (Every 45° → 16 on a 2×2, 48 on a 4×4; lattices the same).

**Areas keep their place; a label click edits that Element (Oct 23, 2026, Diego):** a Generated components area moved by hand (drag or arrows) keeps that place on its Element (`galPos`, saved with the Element) — a Generate no longer stacks it back; the areas never moved still stack under what is above. A click on another Element's area label (not a drag — the board now eats the click that ends a drag, `swallowNextClick` on the label) makes that Element the edited one, so the selection and the edited Element agree. `B.afterMove(ids)` passes the moved sheets.

**Generate makes the edited Element's Components only; each Element keeps its own Grid and Rule** (Oct 27, 2026 — Diego: *mi sembra che ci sia ancora il bug delle rule che vengono ereditate quando cambio component group, quando genero e clicco cambiano tutte*). From Oct 23 to Oct 27 Generate ran the rule for every Element on the board in turn (Diego's *every time I change a rule all the elements generate based on the rule* had been read as a request — it was the bug), and the one Rule panel was everybody's: a group switched to showed the last group's Rule, and a Generate replaced every group's Components. Now Generate is `generate()` on the edited Element; the controls the Generate signature reads (Grid · Rule · Transform axes — `genPanelValues`, 06-component-ui.js) are saved on the Element with its Generated components (`gallery.panel`) and come back on the panel when its group is edited again (`applyGenPanel`, set without their events, the sections synced) — read from the Element's **last Generate signature** first (`genPanelFromSig`: what made its Components), the kept panel only for an Element never generated (Diego's Stack 11:34:02 kept *Random* from the shared panel over its Pinwheel Components the first time it was saved); a clicked Exhaustive / Random Component shows its own Element's run rule (its signature), not the board's last. An Element saved before keeps the panel as it is until it is generated once. Tests: test-fvs-boards (the others' Components unchanged by Generate; a click in another group brings its Rule).

**Sections side by side, by category (Oct 23, 2026, Diego: *non una lunghissima fila verticale … distribuiscila orizzontalmente in categorie sempre*):** the grouped board lays its sections in **lanes** — a lane per category (the rule in Exhaustive / Random, the first word of the section otherwise: Rhythm's *Beat · Two beats · Wave · Connect*, Radial's reading, Lines' direction…), its sections stacked in it; a lane taller than the target splits into the next lane, the target keeping the board about 1.6 : 1 (heights counted in thumbs, a section's three opening rows ≈ one). One gap column between lanes, two when a lane has row labels; each section title spans its own section (`--sec-cols`). `laneLayout` in `fvs/js/05-render-component.js`; every grouping gives `secStart` and `cat`.

**The count in the area's label (Oct 23, 2026, Diego: *move this 51 possible components from the right bar to the component here*):** the Generated components area's label reads *‹Element› · Generated components · 51 · editing* (`aria-label` *… · 51 components …*), every Element's area too, never cut (`max-width: none`); the panel's `#rule-total-hint` says only Exhaustive's cap (*N possible — over the 2,048 cap. Narrow the axes or use Random.*, in `--danger` — the same words as Generate’s name since Oct 25, 2026).

**Random and Exhaustive — every rule's package (Oct 23, 2026, Diego: *yes go ahead*):** they no longer draw from the old families: **Exhaustive** = Uniform + Step turn + Mirror + Checkerboard + Radial + Lines + Rhythm, each as its own Generate makes it (its Turns / Flip / Scale too), the rules this grid cannot run left out, duplicates folded (the first rule keeps it) — Blob: 2×2 64, 4×4 227 (Flip 776; Flip + Scale on 4×4 over the 2,048 cap); **Random** = Count of them drawn by Seed (Fisher–Yates on `mulberry32`), kept in package order. Both grouped a section per rule and its own sections (`allPackages`, `randomPackages` in `fvs/js/06-component-ui.js`; `pkgRv` + `variantGroups` on the board — what Turns / Flip / Scale added after a rule is the row; Checkerboard a section per A, a row per B). Mirror names its variants too (`rv`: *All around · Alternate* × *Plain top left* …). The engine's `ruleRandom` / `ruleExhaustive` / `FAMILIES` stay for the Symbol step and the rule atlas's family table.

**Rhythm — the curated package (Oct 23, 2026, Diego: *vai pacchetto curato*):** only the **Beat** editor stays (the authored input); Mode, Across, Down, Combine, Angle, Amplitude, Period, Row shift, Sizes, Flips, Tile seamlessly and the Connect note are gone. Generate makes Beat × Row shift 0 · 0.5 · 1 · 1.5 · 2; Two beats × Add / One only / Both × Across 2–4 × Down 2–4 × Row shift 0 · 1 × Angle 90 · 180 · 270 (**Turns** on: the angles from Every); Wave × Amplitude 90 · 180 × Row shift 0 · 1 × Period 4 · 6 · 8; Connect tiled and not × 16 draws (**Flip** on: also its mirrored pieces) — 174 on a 4×4 with a Blob (full: ≈ 518, Diego picked curated). **Scale** on adds them again with their own sizes (material, 335); Flip is also added after. Grouped by `rv {sec, col, row}` — a section per mode (Two beats: per Combine · Across · Down), its own columns (Row shift · Angle · Period · Draw) and rows (Row shift); `variantGroups` gives each section its own columns and rows. `ruleOscillator(params)` is the pure builder, `ruleRhythmAll` the package.

**Lines — one rule, the whole package (Oct 22, 2026, Diego):** *Horizontal lines* and *Vertical lines* are one menu entry, **Lines** (`hlines`; `vlines` kept hidden for saved settings); no Mode / Step / Sizes rows and no hint. Generate makes Horizontal and Vertical × Alternate and Ramp × Step 90° · 180° · 270° (4×4: 10 — Ramp 180° = Alternate 180°); **Turns** on: the steps are 0 … Up to by Every; **Scale** on: also the lines with their own sizes (Small · Medium · Large, the material — `flipScaleAfter(list, { scale: false })`); Flip is still added after. Grouped a section per direction · mode, a column per step (`ruleLinesAll`, `ruleLines(axis, { mode, step, sizes })` is the pure builder).

**Radial — the whole package (Oct 22, 2026, Diego):** no *Turn by* row any more; Generate makes every reading the grid can run — **By quadrant · By 2×2 block · By cell** (*Quadrant · Each 2×2 · Cell* before) — × direction × start (4×4: 24; a 2×2, where the three draw the same, 8; odd grids By cell only), grouped a section per reading · direction, a column per start (`RADIAL_READING_NAME`).

**Every rule's own variants grouped (Oct 22, 2026, Diego: *il raggruppamento deve essere fatto sempre per le regole con trasformazioni*):** a rule names each Component's variant `rv {sec, col}` — Step turn and Radial (square cells and lattices): *Clockwise* / *Counter-clockwise* × *Start 0°…* — and the board groups by it even with nothing applied after the rule (`variantGroups`: a section per `sec`, a column per `col`); with Turns / Flip / Scale after it, each section is titled by the variant's name (*Radial · Clockwise · Start 90°*) instead of a number. The other rules get their `rv` as they are tested.

**Checkerboard grouped (Oct 22, 2026, Diego: *qui non c'è il raggruppamento*):** each Component carries its pair `ck {a, b}` (pose = `{r, f, s}`); the board shows **a section per A pose** (*A · Turn 0° · No flip · Scale 75%*), **a row per B's turn** (*B Turn 90°*) and **a column per B's flip × size** (*B · Flip H · Scale 125%*); with plain turns only, one row per A and B's turns across (a 4 × 4 table with its diagonal empty — A = B is not a pair). A section's title and a column's label sit on its topmost thumb (a folded pair can empty a row). `checkerGroups` in `fvs/js/05-render-component.js`; not with Layer colour variants / colourways (flat).

**Generated components grouped — the rule first, then the transformations (Oct 21, 2026, Diego).** When Turns / Flip / Scale
add copies after the rule (each Component carries `xf {t, f, s}` and its `base`), the board's list is grouped: **a section per
variant of the rule** (title *Mirror 1*, *Random 5 · Scale 125% · Flipped* — for Random / Exhaustive the title also says what the
variant holds, since there Flip and Scale are the rule's material — with a rule across the section), **a row per turn** (label
left, *Turn 90°*) and **a column per flip × size** (labels above the section's first row, *Flip H · Scale 125%* — every label names its transformation), × layer inks × colourways. With
only turns added (one column) the turns go **across** and each variant is one row. Explicit grid placement, one child per
Component (`galleryGroups`, `layoutGalleryGroups`); up to 16 columns and 64 sections, else a flat grid; other Elements' areas
stay flat; a missing cell = a copy identical to another variant, folded. Each thumb's name adds its turn / flip / size.

**Flip and Scale since Oct 21, 2026** (plan phase 5): applied **after** the rule like Turns for Uniform, Mirror,
Lines, Rhythm, Step turn and Radial — every Component again mirrored (none · H · V · both) and at each size (Small · Medium ·
Large), one per value (`FS_AFTER`, `flipScaleAfter`); Random and Exhaustive keep them as their material. Lines and Rhythm own
their sizes (switch **Sizes**, 75 · 100 · 125 %) and Rhythm › Connect its mirrored pieces (**Flips**). **Checkerboard since Oct 22, 2026** (Diego: *nella complessità si è persa la potenzialità*): Flip and Scale are its
**material** again, as for Random and Exhaustive — a **pose** = the cell shape's turn × flipped or not (V = H turned 180°, both = 180°) ×
size; Generate lists **the whole package** — every ordered pair of distinct poses, so each board once with A and once with B
on the first cell (2×2: 12 plain · 56 with Flip · 132 with Scale · 552 with both, before the look-alike fold; hexagons every
start of each set of three, 60) — and drops a pair whose A and B draw the same for the Element (a Uniform). **Nothing to pick**
(Diego, Oct 22, 2026: *le combinazioni cella A, cella B e start at devono essere tutte scritte nell'algoritmo*): Cells A /
Cells B, Start at, *Flip B instead of rotate* and the size per side are all gone (the Symbol step keeps its own); Turns is not shown (its turns are its own,
`ruleAxes` rotation `'own'`; a whole-board turn only gave Start at's swapped boards) and the menu never says *Custom*.

**Turns since Oct 21, 2026** (docs/FVS-RULE-TRANSFORMS.md phase 1 — *the Rule decides, Turn transforms*): a switch **Turns**,
**off** by default; on, **Up to** (0–355°) and **Every** (5–180°, 5° steps; a free step may clip on square cells) give
0, Every, 2 × Every … ≤ Up to, (the count line *4 turns* removed Oct 21 — Diego). It is applied **after** the rule: every cell of every Component
turns by each value, one Component per turn (`TURN_AFTER`, `turnAfter`). Checkerboard, Random and Exhaustive keep the cell
shape's own turns inside the rule (`OWN_TURNS`), whatever the switch says, and Turns adds after them. Step turn and Radial
have no Turns row (their turns are their own). The chips and *Free angles* (Oct 15) are gone. Flip and Scale are unchanged
(phase 5).

**Since Oct 16, 2026 (Diego: *I want it back as before but … below the Rule module*):** the axes are their own section again, **Transform axes**, right **after Rule**, and **every axis is always shown**. **Turns** (chips + Free angles) stays; **Flip** and **Scale** are switches (since Oct 21, Diego: *rendi scale e flip un toggle*; were the old checkboxes *Flip (none/H/V/both)* · *Scale*); Scale shows **Small % · Medium % · Large %** (10–400, default 75 · 100 · 125). The Oct 15 text below — inside Rule, only the axes the rule reads, Sizes + How many — is history.

**Since Oct 15, 2026 (Tropism Phase 1, Diego):** the axes are inside the **Rule** section, under the sub-heading **Axes**,
after the rule's own settings — and only the axes the chosen rule reads show (`ruleAxes`, `engine/03-rules.js`): Uniform on square
cells none (a note), Step turn and Radial Scale (their turns are their own — a note), Lines and Rhythm Scale, Rhythm › Connect
Flip, Mirror / Checkerboard / Random / Exhaustive (and Uniform on other cells) all three. A hidden axis keeps its setting.
**Turns** (was *Rotation* — Diego, Oct 15, 2026: *Rotation* stays for single-angle controls) — one toggle per angle the cell shape tiles with (`.seg-ctrl--multi`: square / circle 0 · 90 · 180 · 270°, triangle 0 · 120 · 240°, hexagon 0 · 60 … 300°); **0° is locked on** (the Element as drawn); one angle only = the axis off (the hidden `#chk-axis-rotation` is derived from the chips, so the engine and the tests read it as before). Each cell shape keeps its own set (`#rot-set`, `rotationSet(shape)`), so changing shape loses nothing; by default every step is on = every rule draws as before. **Square cells only:** the disclosure **Free angles** — open, it decides (`#rot-free`, `rotationFree()`) and the chips show what it gives, greyed (`aria-disabled`): **Angles**, a two-handle slider (`Organica.dualRange`, `shared/dual-range.js`), From–To on 0–360° catching on 90° within 8°, and **Step** (15–180 by 15): the angles are From, From + Step … To (`rotationValues()`, `engine/03-rules.js`). **Flip** (none / H / V / both). **Scale** › **Sizes** — From–To % on
10–400 (catching every 50 %) — and **How many** (2–7) evenly spaced; default 75–125, 3 = the old Small · Medium · Large. Lines
and Rhythm pick among N sizes (Ramp / Beat by step, Alternate first · last, Two beats and Wave by level) — the same three when
N = 3. The defaults draw every rule exactly as before: `scripts/test-fvs-axes.sh` (768 cases, rule × grid × axes). The axes are the **space a
rule draws from**: Random and Exhaustive only use the families the active axes allow
(`activeFamilies`), Checkerboard enumerates the active values; Uniform ignores them on square cells. On a cell-shape lattice a
rotation is a step of the cell's own (circle 90°, triangle 120°, hexagon 60°) and Flip uses the
shape's own flips. Mirror reads Rotation as its **turn** (the plain Element turned before it is mirrored). Lines and Rhythm read only the Scale axis (Rhythm › Connect also reads Flip) (their angle comes from their own
controls).

### 5.2a Transforms that look the same — the cases (Oct 21, 2026)

Diego: *remove all the combinations that look the same … only those that create nothing new; track the cases to simplify the
axes.* Two kinds, tracked here; only the first is removed.

**1. The same transform written twice — removed** (`canonicalState`, `fvs/js/engine/03-rules.js`). A cell is a turn + a
mirror; any flip combination is one of those: **flip H + V = a 180° turn** (since Oct 4) and **flip V = flip H + 180°**
(Oct 21). On square cells that leaves **8** transforms, not 16. Pixel-checked: 15 Element shapes × 4 turns × 3 sizes × both
identities, 360 pairs, **0 pixels differ** — exact for any Element, layered or moved, since both sides are the same linear map
about the cell centre. Measured effect (`fvs/_axes-baseline.json`, 56 of 768 cases changed):

| Rule | Before → after | Why |
|---|---|---|
| Mirror | 16 → **8** (× sizes: 48 → 24) | a turned start corner = another start corner |
| Checkerboard, Turns + Flip | 66 → **28** pairs (square); 816 → 220 (hexagon) | 16 states were 8 |
| Exhaustive, Turns + Flip | about half (2×2: 192 → 104; 3×3: 236 → 140) | the same cells counted twice |
| Uniform on circles / hexagons, Turns + Flip | 12 → 8 · 18 → 12 | — |
| Rhythm › Connect | 15 → 13 | — |
| Step turn · Radial · Lines · Random | unchanged | they never write flip V |

What this means for the **Flip axis**: with Turns holding 0° and 180°, *Vertical* and *Both* add nothing that *Horizontal*
does not (they fold onto it); they still add something with Turns off (only 0°).

**2. The Element's own symmetry — removed too, since Oct 21, 2026** (Diego: *always on · nothing in the panel · identical only ·
colours too*). A symmetric Element draws the same under different transforms, so
different cells *look* alike for this Element only. Measured on each shape's defaults (how many of the 8 transforms draw
differently): Blob 8 · Arc, Star, Triangle, Drop, Chevron, Wedge 4 · Lens, Polygon, Segment, Arc truchet 2 · Circle, Cross,
Rounded rect 1 (a blank Freehand 1). It changes with every parameter (a Polygon's sides, a Star's points, a Wedge's angle),
so it is measured at Generate. **How**: `elementLookAlikeClasses` (`fvs/js/06-component-ui.js`, the UI side — it draws on a
canvas) draws the Element alone under every turn of the cell shape × mirrored or not, each fill layer in its own probe colour
(a symmetry that swaps two layers never folds, so Layer colour variants keep their meaning), on a 3-cell canvas (what spills
past the cell counts); the transforms that draw **identically** (antialiasing noise only) share a class, cached per Element.
`withLookAlikeFold` sets `live.cellKey` for the length of Generate, the starter set and the Exhaustive count only —
`componentKey` keys each cell by its class, so `dedupeComponents` and Random's draw fold them; the Figure, the Symbol and any
direct engine call keep `canonicalState`. A moved or stretched Element is simply less symmetric — the drawing says so.
Measured (`scripts/test-fvs-lookalikes.sh`, 2×2, 126 cases: every folded Component has an identical twin kept, none identical
left, the asymmetric Blob loses nothing): Circle / Cross — every rule 1 Component (3 with Scale, one per size); Lens — Step
turn 8 → 2, Exhaustive + Scale 192 → 42; Arc — Mirror 8 → 4, Exhaustive + Flip 104 → 40; Star — Checkerboard + Flip 28 → 10.
The cases: **2a** repeated Components — removed; **2b** Turns chips that add nothing for this Element and **2c** Flip for a
mirror-symmetric Element — nothing in the panel (Diego), the fold takes care of the result. The regression battery runs with
the fold off (`live.lookAlikeFoldOff`) so it keeps pinning the rules themselves.

### 5.3 The rules

The **Rule** select (default **Random seeded**). It is a thumbnail picker (`Organica.selectPicker`, Oct 15, 2026 — Diego: *thumbs that simulate the behaviour*): each rule's pictogram is a 4×4 Component of the letter **F** (the atlas's mark), each cell as that rule turns / flips it on a square grid (the atlas's own cases; Exhaustive = four 2×2 candidates). A rule this grid can't run stays in the menu greyed, with its reason (`showDisabled`). Every named rule reads each cell's column / row,
so it works on any grid size; only a real 2×2 (TL, TR, BL, BR) uses the original four-cell tables.

| Rule | What each cell gets | Available when | Own controls |
|---|---|---|---|
| **Uniform** (key `identity`) | the same Element, unchanged, in every cell — a plain repeat, the baseline: 0°, no flip, scale 1, **one candidate**, whatever the axes (on Circle / Triangle / Hexagon cells: one uniform candidate per state of the active axes — see below) | always | — |
| **Step turn** (key `pinwheel`) | each cell turns one quarter more than the cell before it, in reading order (2×2: 0° 90° / 180° 270°) — **not** a turn around the centre (that is Radial); start × direction = 8 results; bigger grids: step `(col + 2·row) mod 4` — each column +90°, each row +180°, a diagonal drift; one column only alternates 0° / 180°. **On circle / triangle / hexagon cells** the step is the cell's own — hexagon 60° (12 results), triangle 120° (6), circle 90° (8) — in reading order (rows by their top edge, then left to right; `latticeReadingRank`) | ≥ 2 cells | — |
| **Mirror** (key `mirror`) | neighbouring cells are mirror images: one cell plain, across the mirror line its neighbour flipped. **Mirror** row (*Line* until Oct 22, 2026 — icons since, Diego) — where the mirror lines run: **All around** (*Both*) (the side neighbour flipped left–right, the one below top–bottom, the diagonal both) · **Side by side** (*Left–right*: columns — was *Column mirror*) · **Above and below** (*Top–bottom*: rows — was *Row mirror*). **Pattern** row (*Span* until Oct 22) — how far apart: **Alternate** (*Cell*: between every pair of neighbours, the tile repeats; default) · **In pairs** (*Pair*: every two cells, A A′ A′ A) · **Book** (*Whole grid*: one line through the middle, book-matched; with **All around** only the book mirrored both ways — left | right and top | bottom are Side by side / Above and below, Diego, Oct 22, 2026). **Turn** — with the Rotation axis on, the plain Element is first turned 0 / 90 / 180 / 270 and each once-flipped cell takes −R (the render flips, then turns), so it shows the mirror image of the turned Element. Results: turn × plain corner — 16 on a 2×2 (4 with Rotation off). **On cell shapes** (`latticeMirrorKind`): triangles — a true kaleidoscope, every triangle its neighbour reflected across the shared edge (checked on every edge of 6 / 24 / 54 cells); hexagons and hex-packed circles — every other line of cells flipped (hexagons by column left–right, circles by row top–bottom; three cells meet at a corner, so not every neighbour can be a mirror); square-packed circles — as square cells. `GRID_BUILD.mirrorLine`, `mirrorLinesEligible`, `mirrorSpreadsEligible`, `latticeMirrorCells` (Oct 13, 2026) | ≥ 2 cells; Both ≥ 2 columns **and** ≥ 2 rows (Oct 22, 2026 — on one row it was Left–right + a top–bottom flip), Left–right ≥ 2 columns, Top–bottom ≥ 2 rows; Line and Span hidden on hexagon / triangle / hex-packed circle cells (their one mirror; Oct 22, 2026); Pair and Whole grid ≥ 3 cells along the Line and square cells (an option the grid cannot run is hidden, a row with one option left hidden — Oct 22, 2026; greyed with its reason before) | **Mirror** Side by side · Above and below · All around; **Pattern** Alternate · In pairs · Book (icons) |
| — | *Diagonal mirror, Row mirror and Column mirror left the menu on Oct 13, 2026* (hidden options, keys kept for the engine and the regression suite): Diagonal mirror's results are Checkerboard's; Row / Column mirror are Mirror › Line Top–bottom / Left–right. Random / Exhaustive draw Diagonal (not Row / Column mirror, `retired`) | — | — |
| **Checkerboard** | two states A / B alternating like a chess board (A where col + row is even); A and B any two different states of the active axes, **each pair once** (6 with Rotation on, 66 with Rotation + Flip — Oct 13, 2026; Random / Exhaustive keep every ordered pair); the diagonal mirror pattern (R / 90 − R) is among them. **On hexagons and hex-packed circles: three states A · B · C** — (i + 2j) mod 3 on the centres' triangular lattice, every neighbour differs (`latticeThreeClasses`); each set of three once (20 on hexagons, 4 on circles) | ≥ 2 cells, an axis on (else = Uniform) | **Start at** A · B (· C on hexagons / hex-packed circles) — which state sits on the first cell |
| **Radial** | the cells turn around the centre: on a 2×2 a clockwise walk TL → TR → BR → BL, +90° each — the classic pinwheel (TL 0°, TR 90°, BR 180°, BL 270°); start × direction = 8. **Turn by** (Oct 14, 2026) — **Quadrant** (the grid in 4 quadrants, each one step of the walk — one rosette of blocks; default) · **Each 2×2** (a walk per 2×2 block — a rosette per block) · **Cell** (each cell turned by its own angle around the centre, **not snapped** — snapped to 90° it would equal Quadrant on every even grid; on odd grids too, the centre cell at the start; `GRID_BUILD.radialCentre`). Random / Exhaustive draw every reading the grid can run | ≥ 2 cells; Quadrant / Each 2×2 need an even × even grid (greyed with the reason; Cell runs anywhere) | **Turn by** Quadrant · Each 2×2 · Cell |
| **Horizontal lines** / **Vertical lines** | rotation keyed on the row / column: **Alternate** (0 / Step) or **Ramp** (Step × index); with Scale on, the key also cycles Small/Medium/Large | ≥ 2 cells | **Mode** Alternate · Ramp, **Step** 0–270 by 90 |
| **Rhythm** (was Oscillator, Oct 14, 2026) | turns laid out as a rhythm along each row, k = col + ⌊Row shift · row⌋. **Beat**: the turns written as a beat (1–8 steps, each a quarter turn; the panel shows each step as the letter F turned), repeated along k; the old Oscillator = a beat of Period steps with Angle on step Phase (its default = 0° · 90° · 0°). **Two beats**: a beat every *Across* cells along k and every *Down* rows, *Combine* Add (each turns by Angle, twice where they meet) · One only · Both. **Wave**: turn = Amplitude · sin(2π(col + shift·row)/Period), snapped to quarter turns. **Connect**: each cell turned (and flipped, with Flip on) so its ink meets every neighbour already placed on the shared edge (the ink sampled per side, `elementSideCover`), in reading order; **Tile seamlessly** (on by default) wraps the grid round — the last column meets the first, the last row the first, so the Component repeats without a seam (on 3 or more cells along that line); ties drawn from 16 seeds, duplicates folded; a note shows when the Element reaches no edge. Scale: Beat by step, Two beats by beats met, Wave by level | ≥ 2 cells, square cells | **Mode** Beat · Two beats · Wave · Connect, **Beat**, **Across** / **Down** 2–8, **Combine** Add · One only · Both, **Angle** 90 · 180 · 270, **Amplitude** 90 · 180, **Period** 2–12 · 4, **Row shift** 0–2, **Tile seamlessly** (Connect) |
| **Random seeded** | draws a **family** (one of the named symmetries the axes allow), then one of its parameter sets — every result is a real symmetry, never per-cell noise | always; **with no axis on** every draw is the same uniform Component — the axis note says *Random needs an axis on — under Axes (below), pick a second angle in Turns or turn on Flip or Scale; every Component is the same until then.* (Oct 14, 2026; words Oct 15) | **Count** 1–256 (16), **Seed** + dice |
| **Exhaustive** | every family × every parameter set, duplicates folded | always; **over 2,048 results Generate is disabled** (every other rule shows its first 2,048 and a note *Showing 2,048 of N* — the cap was 512 until Oct 15, 2026, raised by Diego; Checkerboard reaches 24,804 on a hexagon lattice with every axis); the Generated components area is 4 columns up to 32 Components, then wider (about 3 : 2, columns in steps of 4 — `galleryCols`); after a Generate that changes the count and resizes the area past 1.25× the board frames it (`fitIfRegrown`, 18-step-boards.js — a Palette edit or a selection never moves the view) and the hint gives the honest count (× layer colour variants); **with no axis on** there is one Component (the uniform one) and the hint says so: *1 possible component — no axis is on. Under Axes, pick a second angle in Turns or turn on Flip or Scale for more.* (Oct 14, 2026; words Oct 15) | — |
| **Manual** *(off the menu since Oct 14, 2026 — Component Edit's Cell properties replace it, §5.6)* | a per-cell editor: Rotation / Flip / Scale for each cell; **Add** puts it on the board | square cells | per-cell selects |

- **On Circle / Triangle / Hexagon cells** only **Uniform, Step turn, Mirror** (see its row), **Radial** (each cell turned towards the
  centre; on triangles the Arc's pivot corner goes to the nearest corner), **Checkerboard** (by
  position — up / down on triangles, a true checkerboard on square-packed circles, three states on hexagons and hex-packed circles), **Random** and
  **Exhaustive** remain (`LATTICE_RULES`); the others grey out (*… needs square cells*). Here
  **Random draws each cell's state independently** from the lattice's states (not from families),
  and Exhaustive = Uniform ∪ Step turn ∪ Mirror (with Flip on) ∪ Radial ∪ Checkerboard. Container / Mask roles are off on these cells.
- **Nothing hidden, nothing twice.** A named rule shows its whole family (the axis it needs is
  implied by the pick — Mirror with Flip off still lists every mirror). Candidates that only
  *paint* alike with this Element (a Circle's 8 Step turns) are folded since Oct 21, 2026 (§5.2a case 2); exact structural
  duplicates are folded (`dedupeComponents` / `canonicalState`: flip H + flip V *is* a 180° turn, and since Oct 21, 2026 flip V alone *is* flip H turned 180° — see §5.2a).
  Random keeps drawing (up to Count × 40 tries) until it has Count distinct results or the space
  runs out.
- An unavailable rule is greyed out; a pick that becomes unavailable falls back to Uniform
  (`syncRuleAvailability`).

### 5.4 Colour in the candidates

- **The cells' inks** follow the Palette's **Colour by** (§4) — a new Element's default, *Element's
  colours*, leaves every cell as the Element; *Palette in order* colours a Component's cells by cell
  order (it differs from By cell order only for saved Elements placed in a Symbol).
  With a divided Element, **Each part the next ink** steps the part inks per cell (§3b).
- **Layer colour variants** (switch under the Rule, shown for any Element with layers or parts; **off by default** since Oct 15, 2026 — Diego).
  Each candidate is repeated for each combination of layer inks; the Element's current inks come
  first; the caption ends with the inks (`inks c/2` = bottom follows the cell, top = Ink 2). Clicking
  a variant makes its inks the Element's own; saving one stores its own inks. Hidden layers do not
  count.
  - **Plain layers**: **on** by default; every Fill layer takes *Follow cell colour* or each ink →
    (inks + 1)^layers.
  - **Colour groups** (made on the Element, §13 *Colour groups*): a group is **one unit** whose
    members follow its **rule**, set here, one per group — **Same ink** · **Tonal** (the group's ink
    on its scale, the top layer lightest) · **Shift together** (the members keep their differences).
    Count = inks^groups × (inks + 1)^free layers. Disabled (not hidden) while the switch is off; a
    rule change runs Generate again.
  - **A divided Element**: **off** by default (kept on its Division, `parts.layerInks`); **on**, one
    variant per ink — every part's ink moved along the Palette by 1, 2, … (`partInkTurns`), not every
    combination.
  - Above 2,048 results the first 2,048 are shown and the board says how many exist (512 until Oct 15, 2026).
- **Colourways** — a section at the bottom of the Component's sections (after Transform axes; on the Element step since Dec 3, 2026; Oct 21, 2026 — Diego: *move it to
  the bottom, make it a toggle*), holding **Layer colour variants** (moved from Rule) and the switch **Each component in its
  colourways** (was the button *Colourways of the selection*, which replaced the list with the selected Component's
  colourways). On, **Generate makes every Component once per colourway** of the live palette — the first is the palette as
  it is, then Roles · Tonal · Tint ground · Dark ground · Accent · Pair, each solved to 3:1 on its paper and ΔE ≥ 6
  (`buildColourways`; detail in §6b) — after the layer-ink variants, up to 2,048 (a note says how many were left out).
  Turning it on or off lights Generate's dot; picking one makes its colourway the live palette.

### 5.5 Generate, the starter set, the board

- **Generate components** (the floatbar's first group, *Component*, icon `generate` — the panel's Generate button went
  Oct 15, 2026, one source) runs the rule and **replaces** the edited Element's set of candidates, then plays Symbol's
  arrival on the first 32 new sheets (`runComponentArrival`, 08-symbol-grid.js); Manual's reads **Add component** and appends
  one instead. Hidden in Component Edit. **The dot** (`.is-stale`, O-74): lit when the Grid or Rule sections (Axes included)
  or the cell shape differ from the last run (`generateInputsSig` vs `state.componentGenSig`, kept per Element); Palette does
  not light it; cleared by Generate, Undo, or going back to the last run's settings; the name reads *… — the rule changed*.
  An over-cap Exhaustive makes it `aria-disabled` with the reason in its name, shown as a notice on click. **Clear board** (the floatbar eraser, hold to confirm — the panel's own button went Oct 15, 2026; one Component goes with Select + Delete) empties every Element's set. The candidates are drawn
  on the Element board as **Generated components** — one area per Element, to the right of it, 4 across, at 2× (§13;
  on the Component board until Dec 3, 2026). **Clear board** is the Element step's one Clear board since Dec 3, 2026:
  it empties the Elements **and** their Components (the Element left gets an empty set of its own, not the starter set).
  A click selects one; a click in another Element's area edits that Element and selects it.
- **The starter set**: an Element never generated shows each starter rule's first 4 candidates —
  square cells: Checkerboard, Step turn, Mirror, Radial (when eligible); other cells: Radial,
  Checkerboard, Uniform. It stays **live** (follows the Element and the grid) until an explicit
  action — Generate, Add, Clear, a library load (`starterComponents`, `componentAutoGenerated`). Since Dec 3, 2026 it is
  drawn at boot on the Element step (it was drawn when the Component step opened); the Figure evaluator's pristine model
  still starts with no generated list (`captureFigurePristine`, `00-core.js`).
- **Drawing**: a plain-Fill stack is drawn **layer by layer across the cells** (`layerPasses`), so a
  layer reaching into the next cell stays under that cell's upper layers; masks and per-cell content
  keep cell-by-cell drawing (§13 *Component board*).

### 5.6 Component Edit

Double-click a candidate (or Enter on the selected one) → **Component Edit**, the board's single
view. Columns, rows and the rule are frozen while editing. Since **Tropism Phase 0** (Oct 14, 2026 —
Diego: *create unique components manually; the Symbol workflow is one of the best for doing so*) the
cells are made by hand the Symbol way:
- **Grid** (the panel's first section in Edit, square cells — Oct 14, 2026, Diego: *each component can have a different
  grid*): **Columns** · **Rows** 2–8 (a Component's grid starts at 2 × 2 — Diego), the track borders dragged on the canvas (Symbol's dashed handles + the % of each
  column / row outside the sheet), **Even tracks**, **Apply grid to all** (two clicks: the step takes this grid and the
  other Components are made again on it; one with its own grid keeps it). Added cells continue the rule that made the
  Component (its candidates on the new grid — the one agreeing with the cells kept), else repeat the Component's cells;
  kept cells are untouched. The step's Grid and Rule (with its Axes) hide while Edit shows. *Save as new component*
  gives it its own `grid` ({cols, rows, colWeights?, rowWeights?}) when it differs from the step's (`gridOf(comp)` —
  every drawer reads it; the step's Cell size and Gap still apply); the gallery keeps it whatever the step's grid.
  **Show guides** (floatbar, Edit only — Symbol's toggle) shows / hides the track borders and their %. Uneven tracks: `colWeights` / `rowWeights` in `Organica.shapes.resolveGridCells` (shared), a rectangular cell
  (`cellW × cellH` on the item; the Element contained in its shorter side, Stretch / Cover fill the rectangle). The step's
  Columns / Rows go to 8 too.
- **Cells**: click, ⌘ / Shift-click, marquee, **⌘A** = every cell; a **second click** on a picked cell
  opens **Choose content** (Seeds and the Element's states; **Empty** = an empty cell; a plain Seed keeps
  the cell's turn, an Element tile sets it); a saved Element dragged from the Library rail onto a cell
  (or the selection); **Delete** empties the picked cells (`cell.empty` — nothing drawn, still selectable).
- **Cell properties** (after Grid, shown only in Edit — trimmed Oct 14, 2026 by Diego): **Edit shape…** (opens the
  Element panel limited to what is inside the layers — each layer, its place and look, the Shape picker and the
  shape's own controls; the Layers whole since Dec 2, 2026 (Diego: add, delete, colour, role, group — a click on a layer
  button reaches the picked cells as any edit); no Split / Divide into parts, no Palette, no Element-wide place: those
  are the Element step's, or a new Element — Diego, Oct 14, 2026; `.is-ce-shaping` in
  fvs.css; every edit goes to the picked cells; a click on a cell comes back) · **Default** (the
  Component's own Element) · **Rotation** (a slider, −180…180°, as the Element's) · **Flip** (two toggles: horizontal,
  vertical) · **Scale** (always — it scales a Fixed size too) · **Size** (Fixed size) · **Cover axis** (Cover) ·
  **Padding %** (Horizontal · Vertical or per side → `cell.pad`) · **Lock cell (edits skip it)** → `cell.locked`.
  **Colour** (Nov 23, 2026 — the Symbol's rows: *Follow palette* · *Ink n* · *Custom…*, then *● Overrides the palette* ·
  Reset → `cell.color`; the cell's ink wins over Colour by). **Delete** empties the picked cells (`cell.empty`).
  Fit is the floatbar's only; no Selected / Content rows (`cellPropsHTML('ce-', { component: true })` →
  `componentCellPropsHTML`, 11-symbol-ui.js). A saved Component keeps its cells' own inks wherever it is drawn from the
  library — in a Symbol cell, in thumbnails, in Suggest (`entryItemInk`, engine/00-core.js; before Nov 23 the rule's ink
  replaced them); a recoloured copy (a colourway) moves an own ink that is one of the palette's inks by place, a free
  colour stays.
- **Floatbar in Edit**: Show grid · **Clip to cell** (Symbol's toggle — the panel's switch) · **Show guides** ·
  **Cell fit** · Undo.
- **Cell fit** on the floatbar (Dec 10, 2026 — Diego, O-128 b; an inline group until then): one button, **Cell fit**
  (`#btn-ce-cellfit`, icon `fvs-cell-fit` + `chevron-up`, `aria-expanded`, `aria-controls`), opens a **second-layer
  bar** above it (`#ce-cellfit-layer`, `.fvs-flyout--bar`, `role="group"` *Cell fit*, `data-floatbar-layer`) with
  Contain · Stretch · Cover · Fixed size | the 9-point Anchor — the same pattern, words and motion as Roots symbols'
  (§ Symbol floatbar *Cell fit — a second layer over one button*); open until the same button is pressed again,
  closing it closes Anchor's flyout, and it closes when Component Edit ends (`18-step-boards.js`
  `setCeCellFitOpen`). The buttons keep their ids (`#btn-ce-fit-*`, `#btn-ce-anchor`) and act on the picked cells, on
  every cell when none is picked (their names say which).
- The fields are drawn by `withCellPlace` (engine/04-appearance.js — Symbol's `Organica.shapes.
  resolveCellPlacement` in the cell's square box → `kx/ky` + `dx/dy` on the item; absent = the drawing as
  before) everywhere a Component is drawn (gallery, export, Container / Mask, a Component in a Symbol);
  they count in `componentKey`.
- **Undo** (⌘Z / the floatbar's Undo) steps back through the cell edits while Edit is open — a slider
  drag is one step, every other edit its own.
- **Part colours** (divided Element): the strip under the toolbar — **Part**, the inks, **Clear part
  colour** → `cell.partInks` (§3b R3).
- **Save as new component** keeps the edit; *Back to board* / Esc discards the working copy.
- The **Manual** rule left the Rule menu (hidden, kept for the engine and saved Components) — Component
  Edit replaces it.

### 5.7 Role and Blend

The **Role** section (Blend · Role) shows only in **Component Edit** (Diego, Oct 15, 2026): it sets how the edited Component draws and behaves in a Symbol, not what Generate makes.

- **Blend** — **Normal** · **Multiply** (overlapping cell inks multiply, also with the Paper; saved as
  `entry.blend` only when Multiply) — §3a.
- **Role** — **Normal** · **Container** (this Component's silhouette **clips** a saved underlying
  Component) · **Mask** (it **knocks it out**); *Pick underlying component…* / *Remove*. Square cells only.

### 5.8 Saving and undo

- **Quick save** (the circle on a candidate): saves it to the library as *‹rule name› ‹time›* — the menu's word, *Uniform 14:02*, *Step turn 14:02* (`ruleLabel`, engine/03-rules.js; until Oct 13, 2026 the code key, *identity 14:02*; names already saved are kept) (no
  message; its ✓ says it; a second click on the ✓ removes it). **Save all to library**: every
  candidate of the **edited Element's** set, already-saved ones skipped, *Saved n Components* — since Dec 3, 2026 a
  floatbar button on the Element step (`save` icon, `#btn-save-all-components`, *Save all components to library*; it was
  the rail's Components head, gone with that group); with nothing new it says *Every Component is saved*, or with no
  Components *No Components yet — press Generate components* (`saveAllComponentsToLibrary`, `07-library.js`).
  A saved Component keeps its Element, grid, cells, palette and rule, Paper + texture, layer inks,
  part colours, blend, role and clip — so it draws the same inside Symbols and Figures (§7).
  Its thumbnails (Library, rail, Library view, the Pick-underlying and cell-content lists) draw with its **own saved look**
  too — Style, stretch, Paper texture (Oct 26, 2026: they used the live panel's, so editing the Element changed every saved
  thumbnail while the Symbol kept drawing the saved Component). `scripts/test-fvs-pipeline.sh` follows one Component
  Element → gallery → saved → edited → Symbol on 11 cases (paper colours, transparent, Paper patterns, inks, Colour by,
  Style, stretch, layers) and a saved Element dropped in a Symbol.
- **Saved versions** (Oct 26, 2026 — Diego): a Generated component's save circle follows **what it draws** — ✓ only
  while the library holds that exact drawing (`entryVersionKey`: seed, look, grid, inks, Colour by, Paper, cells, role,
  blend, clip — never the name or time), as Saved Elements do. Editing the Element turns it back into **+**, named
  *Save this version to library — an earlier version is saved as “‹name›”*, which saves the new version as **another**
  Component (the earlier one stays, and so do the Symbols using it); going back to the saved look lights ✓ again; ✓
  removes only its own version. `comp.savedNames` keeps the history (newest last, kept across reloads with the Element's
  Generated components). **Save all** skips what is saved by content. The Library view's tile then offers **Replace** on
  the earlier version (*Replace ‹name› with the current version*, a confirm — *Symbols that use it change too*): the saved
  Component takes the current version under the same name. Test: `scripts/test-fvs-versions.sh`.
- **Undo** (floatbar, ⌘Z — the Component step's until Dec 3, 2026): the last **20** steps of Generate, Add, Clear /
  Clear board (all Elements at once), Colourways and Save as new component; each step remembers its
  Element, so undoing a step of another Element edits that Element first. It never touches the Element. Since Dec 3,
  2026 the Element step has **one Undo** (`#btn-board-undo-element`, ⌘Z) over both histories: each step carries a time
  (`t`), and Undo takes back the **newer** of the Element board's last step and this one (`componentUndoTop`,
  `06-component-ui.js`; `18-step-boards.js`). Component Edit keeps its own Undo (`#btn-undo-components`).

### 5.9 Where the rest lives

§3a cell shapes (lattices, Grid shape counts, Show grid, Blend, Match cell in the Symbol) · §3b parts
and part colours · §4 Palette / Colour by · §6a layer roles · §6b Colourways and Recolour · §7 the
library (save, rename, delete, double-click to edit) · §13 the Element board's Generated components and the Component board (
Component Edit gestures, layer-by-layer drawing, Clip to cell) and the Element board's colour groups.
The Symbol has its **own** rules (§6 — including its own Rhythm, the Component’s Beat only: Angle on step Phase of Period); do not confuse them with these.

---

## 6. Symbol

The Symbol is the composition: a page, a grid inside it, and saved Components in
its cells.

- **Canvas** — a format (Square 1:1, Portrait 4:5, Landscape 16:9, Vertical 9:16,
  Widescreen 3:2, A4/A3/Letter, or Custom), **Screen** (px) or **Print** (mm/in,
  DPI, bleed), and a margin (% of the short side). The page is stored on the
  grid's own Loom model (`canvas.fvsFrame`), so it travels with saved Symbols and
  the Grid tier with no extra field. In Print the Export follows the canvas: SVG at
  the physical size with the paper extended into the bleed and crop marks; PNG at
  the canvas DPI with the DPI written into the file.
- **Symbol grid** — live (Oct 27, 2026 — Diego: *al cambio di tipologia di grid si aggiorna automaticamente la canvas e la
  grid … elimina generate grid in canvas*): the generator, its parameters and the Canvas rebuild the grid at once (no
  button), one of Loom's own generators
  (Rectangular, Bento, Wave, Masonry, Hexagonal, Triangular, Diamond, Circular,
  Radial, Organic, Fractal, Spiral — `loom/js/generators/registry.js`, imported as
  ES modules) inside the canvas margin, gap 0 so cells meet. (*Load JSON grid* — a grid file
  exported from Loom, in its own frame — was removed Dec 3, 2026, Diego: *eliminiamo questa funzione da FVS*; Loom keeps
  its export.) (The former *More grids*
  block — saved Loom grids, ready-made Bento/Hexagonal, Square N×M, Triangle — was
  removed Oct 2, 2026.) The preview fits any proportion.
  **Columns / Rows** are Loom's ranges (Oct 27, 2026 — Diego: *aumenta il numero di col e rows … a partire da Loom*):
  2–24 on Rectangular, Bento, Wave, Masonry; the lattices their Loom minimum and maximum (Hexagonal / Circular 3–24,
  Triangular / Diamond 3–30); the source is `ranges` in `loom/js/generators/registry.js`, and
  `scripts/test-fvs-symbol-grid.mjs` checks `SYMGRID_GENS` agrees (Rings, Cells, Depth keep the Symbol's own). The old
  *Symbol band* (25–64 cells) gives way to a cap: a Symbol holds at most **2,048 cells** (`SYMBOL_CELL_CAP`; past it the
  grid section says so and keeps the last grid). **Square cells** (Rectangular, Bento — a switch after Rows, Diego): Columns ×
  Rows as chosen, every cell an exact square of the larger side that fits both ways, the grid centred — the leftover on
  the long side goes to the margin (Rows was derived from Columns and hidden for a few hours the same day; Diego: keep
  Rows). The section's hint reads *6 × 8 · 48 cells*. **Overflow** (a switch after Square cells, always shown and working with or without it — Diego, Oct 27, 2026: *sempre visibile e funzionante a prescindere dello square cells*; first: *si vanno a
  riempire anche gli spazi rimasti vuoti e le celle tagliate fuori dalla canvas vengono nascoste*): the same squares go
  on past Columns × Rows to the canvas's edges, margin included, on the same lattice — the chosen grid stays where it
  was, in the middle — and a square the edge cuts is cut by the canvas (the export is the canvas). The model gets the
  extra tracks (6 × 6 on Portrait 4:5 → 8 × 10 · 80 cells); the Symbol's frame keeps what was asked. **Keep margin** (a switch
  after Overflow, shown only with Overflow, Square cells or not — Diego, Oct 27, 2026: *all'overflow aggiungi anche la possibilità di avere il
  margine*): the squares go on only to the margin's box and are cut at the margin line (`grid.clipRect`; the SVG clips
  there, the PNG too — the margin stays Paper and its pattern). The 2–24 range is for what is asked: the tracks Overflow adds may
  pass it (the cell cap counts them). Debugged Oct 27, 2026: 5 canvases × margins 0 / 5 / 15 / 25 % × Square cells ×
  Overflow × Keep margin × Rectangular / Bento — 240 cases, sizes, places, the margin clip and the export checked.
  **Overflow and Keep margin on Radial and the lattices** (Hexagonal, Triangular, Diamond, Circular — Diego, Oct 27, 2026,
  after the analysis: only where a lattice can go on; not Organic, Fractal, Spiral, nor Wave / Masonry for now): the two
  switches after the generator's last count; Loom's generators take `reach` (the canvas's edges around the margin's box —
  `symbolGridModel` passes it) and continue their own cells past the margin, cut at the canvas. The lattices already cut
  at the margin, so Keep margin there is what they always did (byte-identical); Radial's rings go on until the corners are
  covered — with Keep margin the margin box's corners. E.g. Portrait 4:5, margin 8 %: Hexagonal 53 → 77 cells,
  Radial 36 → 76. The grid is
  centred by Loom's own **`grid.offset`** (`{ x, y }`, where the tracks start inside the margin's box —
  `loom/js/json-model.js` `gridOffset`; `Organica.loadLoomGrid` adds it, and so do the Symbol's guides and track
  handles); absent on every other grid and every model saved before, so they are unchanged. Dragging a border turns
  Square cells off. The grid section's errors name the generator's own counts (*Columns or Rows*, *Columns*, *Rings or
  Sectors* …): *No cells — enlarge the canvas, or lower ‹counts›.* · *‹n› cells — a Symbol holds at most 2,048: lower
  ‹counts›.* · *The canvas is too small for this grid — enlarge it, or lower ‹counts›.* (`fvs/js/08-symbol-grid.js`).
  **The contents repeat** (Diego): when the grid changes, the cells take the old ones as a motif — on Columns × Rows
  grids by row and column, wrapped (`carrySymbolCells`), on the others by order; a grid that shrinks keeps its first rows
  and columns; borders dragged on Rectangular stay when only the canvas changes. Filling the cells is **Fill the grid**
  (floatbar) and the **Fill** section — never the grid section. **Canvas formats** in two groups, *Screen* and *Print*,
  one name per size and the platform as the row's hint: Square 1:1 (Instagram post · LinkedIn), Portrait 4:5 (Instagram
  portrait), Portrait 3:4 (Instagram grid), Portrait 2:3 (Pinterest), Vertical 9:16 (Instagram story and reel),
  Landscape 16:9 (X · YouTube), Landscape 1.91:1 (Instagram landscape · link preview), Widescreen 3:2; A4, A3, Letter.
  Every Screen format exports at its own size (SVG viewBox, PNG ×1 — checked). **Story safe zone** (O-77, Diego: option 1): on a 9:16 canvas a
  dashed guide under **Show guides** marks the area clear of Instagram's chrome (top 14 %, bottom 35 %, sides 6 % —
  Loom's `STORY_SAFE`, mirrored as `STORY_SAFE` in engine/08); screen only, never exported (`storySafeOverlaySVG`).
- **View toggles (floatbar)** — four icon buttons in the Symbol step's floatbar (on =
  the icon at full strength, as everywhere in the bar): **Show grid** (the grid's own lines; *Show loaded grid* until Oct 8, 2026), **Clip to
  cell** (content cut at the cell's edge — the one that is in the export and saved
  with the Symbol), **Show cover crop** (what a Cover fit crops away) and **Show
  guides** (Oct 5, 2026 — was *Show column/row guides*): every helper line on the sheet, the
  column/row guides (rectangular grids) and the dashed outlines of empty cells (every grid shape;
  on a rectangular grid only the outer frame, the guides already draw the inner borders). Off = a
  clean sheet; cells still highlight on hover and drag. Only the guides start on; a new grid starts unclipped (it
  started clipped until Oct 2, 2026 — saved Symbols keep what they were saved with) — except a grid of
  **polygon cells** (hexagons, triangles, Voronoi…), which starts with **Clip to cell on** (Oct 5, 2026):
  there Cover and Stretch size the content to the cell's bounding box and would spill into the
  neighbours.
- **The empty Symbol is its grid** (Oct 5, 2026 — grid first, content second). Entering the
  Symbol step with no grid builds the panel's grid (canvas, generator, parameters) with every
  cell **empty**: each one drawn with a dashed outline while *Show guides* is on (`--border-strong`, the file's 6 5 dash;
  hover = ink + a light wash), a drop target for the Library rail and a click target for
  Choose content. Building by hand needs no button. The panel is always the grid's source: a change to the canvas or
  the generator rebuilds it live, empty or not (Oct 27, 2026; until then only while every cell was empty). Outline contrast on the default
  Paper: 3.65:1 light, 4.73:1 dark.
- **The Symbol floatbar** (Oct 5, 2026) — named groups (`.org-floatbar__group`) between
  separators: **Symbol** (Fill the grid · Variations · Clear) | **Cell fit** | **View** (loaded grid · cover crop · guides; *clip* moved into Cell fit, Dec 3, 2026), then Export
  (since then also *Board* and *Tool* first — §13, *Several Symbols*).
  A pressed Fit or View button keeps its own wash while you hover others; the moving highlight
  follows the pointer only.
- **Cell fit — a second layer over one button** (Dec 3, 2026 — Diego; was the group *Fit in cell*, ledger §2
  2026-12-03). The Fit group is one button, **Cell fit** (`#btn-symbol-cellfit`, icon `fvs-cell-fit` + a
  `chevron-up` that turns 180° while open, `aria-expanded`, `aria-controls`). Pressed, it opens the group as a
  **second-layer bar** above it (`#symbol-cellfit-layer`, `.fvs-flyout.fvs-flyout--bar`, `role="group"`
  `aria-label="Cell fit"`, `data-floatbar-layer`): Contain · Stretch · Cover · Fixed size · Repeat · Match cell |
  Anchor (its nine-position flyout opens from inside the layer) · **Clip to cell** (`#btn-symbol-view-clip`, moved
  from View the same day — Diego: it acts on the selected cells, a cell property like Fit and Anchor, not a view). The layer **stays open until the same button is
  pressed again** — no outside-click or Esc close, so it is not `Organica.popover`; closing it closes Anchor's flyout
  too (`12-shell.js` `setCellFitOpen`). Motion: it rises out of the button and settles with a soft overshoot
  (`--dur-settle`, `--ease-overshoot-soft`), the buttons arriving one after another (`--i` × `--dur-stagger` / 2);
  closing falls and fades at once (`--dur-base`, `--ease-out`); transform + opacity only, reduced motion collapses
  it. The layer has its own hover pill (`Organica.floatbarPill` mounts on `[data-floatbar-layer]`) and the main
  bar's pill rests on the open Cell fit button; no tail. While the layer is open, the bar's hovered / focused button rises above it (`z-index` in `fvs/fvs.css`) so its
  tooltip is not drawn under the layer. The buttons' ids, names (*‹fit› · ‹target›*) and the
  selection rule are unchanged. Why: the Symbol bar had grown to 996 px on a 983 px stage (with the Board group);
  it is 768 px now. Component Edit uses the same second layer since Dec 10, 2026 (`#btn-ce-cellfit`, §5.6); the
  Figure's Compose keeps the inline group, named *Cell fit*.
- **Fill the grid (floatbar)** (Oct 5, 2026; labelled *Generate* until the same day) — the first icon of the Symbol step's floatbar (`generate`: a grid with two cells filled,
  `#btn-symbol-generate`). On an empty grid it fills the **current** grid (borders dragged by hand
  are kept) with Suggest or Arrange, as the Fill section says, then the arrival plays: one pane per
  cell shows a filtered copy of the Symbol that goes from blank paper to a few blurred,
  high-contrast, rippling masses and then to sharp, one cell after another in a scattered order
  (1 s per cell, the whole sweep about 2 s; nothing with *reduce motion*; preview only, the panes
  take no clicks). Otherwise it stays visible but disabled (`aria-disabled`, still focusable), the
  reason in its tooltip: *Fill the grid — clear the Symbol first* (a filled grid — the Symbol has no
  undo, so Fill the grid never overwrites a composition) or *Fill the grid — save an Element or a Component
  first*; a click shows the reason as a notice. (Until Oct 5 it sat in a glass pane over the
  empty grid.)
- **Clear Symbol (floatbar)** (Oct 5, 2026) — an `eraser` icon, third in the Symbol
  step's floatbar (after Fill the grid and Variations, in the same group), shown with the grid and **disabled while every
  cell is empty** (nothing to clear). **Hold to
  confirm** (`data-hold`, Oct 5, 2026): press and hold 1 s (or Space / Enter) — a red ring
  fills round the button and the eraser's tip rubs out the line under it; let go early and nothing happens. Its tooltip reads *Clear Symbol —
  hold to confirm*. A plain click (voice control, switch access) falls back to two clicks
  (*Clear Symbol — click again to confirm*). After clearing, focus goes to Fill the grid. It empties every cell and keeps the
  grid (borders dragged by hand too), clears the selection and the variations, so the
  Symbol is back to its empty grid. Saved Symbols are not touched.
- **Blend › Multiply keeps a Component's Paper texture** (Oct 27, 2026 — Diego: *quando faccio il drag e drop di un component con
  un pattern di righe … il pattern in symbol non viene mostrato*): Multiply drops each Component's Paper so its inks multiply
  onto the Symbol's — the Paper's texture (Lines, Dots … drawn in the Component's inks) went with it. Now only the flat
  Paper goes: the texture is drawn under the Component's ink inside its multiply group (SVG) and on its ink layer (canvas /
  PNG). test-fvs-paper-tile (8).
- **Clip to cell reaches twice the bleed** (Oct 27, 2026 — Diego: *ci sono dei pixel tra le celle*): with the clip edge exactly
  on the bled content's edge (`symbolBleed`), the app's own browser (GPU raster) softened both edges on the same line and
  the Paper showed through as a hairline between cells — exports and a software raster were clean. The clip now reaches
  `CLIP_REACH` (2) × the bleed (`bleedCellOutline`, engine/09), so the edges no longer meet; what a cell overflows stops
  a hair further. Reproduced and checked in the app's browser on Diego's own Symbol. Regression re-recorded (36 clipped
  Symbol / grid / Figure cases: the clip rect only).
- **Resize columns and rows by dragging** — on any rect grid that has tracks
  (Rectangular, Bento, Wave, a plain square…) each inner border shows a dashed
  handle on the preview (never exported). Drag it: the two tracks either side trade
  size, the total stays, the cells keep their content, and a track never goes below
  4% of the grid. On *Rectangular* the Column / Row weights fields follow live
  (mean 1, two decimals); a later Canvas change keeps them, a new Columns / Rows count resets them.
- **Components pool** — the saved Components the Symbol is built from. It fills itself, with no
  panel section (the *Components · N in the pool* section with its weights and *+ Add Components…*
  was removed on Oct 4, 2026, `40b71e8`): the first Symbol visit takes the 8 most recently saved,
  weight ×1, and a Component saved later joins it straight away (the oldest leaves when 8 are in).
  With no saved Component the pool is the saved Elements instead (§7).
- **Fill**
  - **Suggest** (default) — proposes whole Symbols from the palette (§6a).
  - **Arrange (palette)** — places the palette by a rule: Random (by weight),
    Checkerboard (first two), Rows, Columns, Diagonal bands, 2×2 blocks, Rings,
    Sectors, Wave bands, Up/down (triangles). The n-th class takes the n-th
    Component. Fit: Stretch or Contain. Locked cells stay.
  - **Rule** — transforms only (Rhythm, Checkerboard, Rows, Columns, Radial,
    Wave, Orientation, Random), lock-aware, with Reset & apply to all. Each rule snaps its own angle: Radial and Wave by their **Snap to 90°** box (on by default), the others are 90° steps by construction. Since Oct 7, 2026 the applier keeps the rule's angle (folded into 0–360°) — before, it always snapped to 90°, so Snap off did nothing. A free angle shows in Cell properties → Rotation as its own option ("Set by the rule").
  - **Manual** — click a cell to select it; drag to select several; ⌘-click (Ctrl-click on
    Windows; Shift also works) adds or removes a cell. A click only selects: **click a
    selected cell again, or double-click a cell, to open Choose content** for the whole
    selection. Every Cell-properties change, Fit, Anchor and *Choose…* applies to the selection.
- **Choose content** — the **Element** itself (as it is, or in the six states of the Element
  step's strip: 90° / 180° / 270° / Flip H / Flip V / Flip H+V — the cell keeps the Element's
  settings as they are at that moment, layers included; a layer that follows the cell colour
  is pinned to the palette's first ink, the one the Element step shows it in, so no layer
  disappears into another), a saved Component or **Empty**, with an **Apply to all
  cells** switch. The plain default Seeds are no longer offered as Symbol content (old Symbols with
  Seed cells, and the Figure tier's lattices, still render them).
- **Cell properties** — rotation, flip, fit, scale, padding, **Lock**,
  and **Colour**: *Follow palette* (default) or an explicit override (a palette
  colour or a free one). An override is flagged, and **Reset** returns the cell
  to the palette.
- **Padding** (`05fa0ae`, Diego, Oct 13, 2026: *total and per side … copy as Figma does*; O-70 f) — a
  sub-label **Padding %** over two icon-prefixed number boxes, **Horizontal** (`pad-horizontal`) and
  **Vertical** (`pad-vertical`), and a **Padding per side** toggle (`.org-btn.org-btn--icon`, `pad-sides`,
  `aria-pressed`) that swaps them for four boxes in Figma's order, **Left · Top / Right · Bottom**
  (`pad-left` / `pad-top` / `pad-right` / `pad-bottom`). Each value is a share of the cell **on that
  side**, 0–45 %, so the box never closes. A cell whose sides differ opens the four boxes by itself;
  Horizontal / Vertical show an empty field with the placeholder **Mixed** when their pair differs (Figma's
  behaviour). A field writes its side(s) on every selected cell and keeps that cell's other sides. Model:
  `cell.pad = {t, r, b, l}`; `Organica.shapes.cellPads(cell)` + `resolveCellPlacement` shrink the box per side
  and move its centre by `(l − r) / 2`, `(t − b) / 2`. An older cell's **`padding`** (a *total*) reads as half
  on each side and draws exactly as before — the key is never removed; choosing new content resets both. The
  same block is Compose's Manual fill (`CELL_KEYS` / `COMPOSE_CELL_FIELDS` carry `pad`; the rule text reads
  *Padding 12*, *Padding 12 · 5* or *Padding 30 · 5 · 12 · 0*). CSS `.fvs-pad` / `.fvs-pad-box` in
  `fvs/fvs.css` = Loom's margin boxes (`.margin-corner-box`), instance 2 (ledger §4). Words built with the
  design-system CONSULT's recommendations (Padding per side, Padding %, Mixed, Figma's order) — Diego's to
  change. Test: `scripts/test-fvs-element-units.sh` (35 checks, light + dark).
- **Fit and Anchor** — in the floatbar of the Symbol step, one control for both scopes: with
  cells selected on the canvas they act on the **selection**; with none selected, on **every
  cell**. The tooltip names the target ("Cover · 2 selected cells" / "Cover · all cells").
  - **Fit**: four line icons — Contain / Stretch (was *Fill* until Oct 5, 2026) / Cover / Fixed size (a wide cell and what a round
    content does in it; Fixed has a dashed cell). An icon is pressed only when every target
    cell holds that value (mixed = none). Cover resets Cover axis to Auto; Fixed starts from
    the median cell size.
  - **Repeat** (Nov 26, 2026, backlog 1.4 — Diego: *Ripeti sulla cella*): a fifth Fit, in **Cell properties › Fit** (offered on a
    **Component** cell; hidden and disabled for an Element or an empty cell, and in Component Edit) and in the floatbar
    (icon `fvs-repeat`: the wide cell with three small circles, after Fixed size; O-111 b, Diego, Nov 26, 2026 — off with no
    Component in the target, its label says *Components only* on a mixed one, and it writes Component cells only). The Component is laid **n times along the cell's long side**, each copy at the size of the
    short side — n = round(cell length ÷ copy length), at least 1 — as one strip stretched to close the cell (at most half a
    copy's slack). So one 1 × 1 Component fills a band of any length: a long bento cell, a block (Cells › In proportion /
    Its grid size — the strip runs along the block) or a cell of any proportion; a 2 × 1 Component repeats half as often.
    A cell turned 90° / 270° still repeats along the cell. A square cell = one copy = Stretch. An Element cell set to
    Repeat (a mixed selection) draws as Contain. The note under Fit says what it does. Code: `repeatStrip` /
    `repeatPlacement` in `fvs/js/engine/09-symbol-render.js`, in `buildSymbolItems`, so preview, SVG, PNG and the Figure
    agree (≤ 1 % of pixels, measured). Test: `scripts/test-fvs-symbol-repeat.mjs` (11 checks).
  - **Anchor**: one button after the Fit icons; a click raises a small flyout with the nine
    positions and nothing else, and picking one closes it. The button's icon is the
    position itself (a dot in a cell, a dash when the target cells differ). Anchor shows only
    where the content does not match its cell (Cover, Fixed, Contain): when every target cell
    is on Fill at 100% the button is disabled (its tooltip says why) and an open grid closes. This is the only Anchor control — the
    grids in the Symbol grid section and in Cell properties were removed.
  A control is on only when using it would change the drawing of at least one target cell
  (the same rule with or without a selection):
  - no content at all (Empty cells, no grid yet) → Fit and Anchor off; in a mixed group they
    read the cells that hold something;
  - Contain / Stretch / Cover that would place every target exactly as it is now → that icon off,
    its tooltip says "same result as now" (a round content in a square cell: the three are the
    same picture). Fixed size stays available — it changes what the cell does next (its own Size);
  - Anchor when no target has room to move in (the content is exactly its cell) → off. Both write the same per-cell fields as Cell
  properties → Fit.

- **The Symbol's Palette** (Oct 26, 2026 — Diego: a Paper changed on the Symbol step changed the Element and its
  Components): inks, Colour by, Paper and Paper texture are the **Symbol's own** once changed on the Symbol step
  (`state.symbolPalette.own`); until then the Symbol follows the edited Element's. Changing step swaps the panel's
  Palette (`symbolPaletteSwap`, 18-step-boards.js): the Element's goes back on its Element, the Symbol's comes in; on the
  Symbol step the board writes nothing into the Element. Kept with the working Symbol (`fvs-symbol-work` › `palette`) and,
  as before, in a saved Symbol. The Palette title reads *Palette · Symbol’s own* there once it is changed on the Symbol step (while it still follows the Element, plain *Palette*).
  - **Keep own colours** (Dec 1, 2026 — Diego: the Symbol's Palette reaches the whole Symbol, by slot). A switch under
    the strip, before Colour by, on the Symbol step only (`#row-contents-own` / `#chk-contents-own`; shown by
    `syncColorRuleUI`, 00-core.js, re-run on every step change in `setTier`). **On** (the default, every Symbol, new ones
    too): today's drawing, byte-identical — a saved Component draws its own inks, a saved Element its own when Colour by
    is *Element's colours* or *Palette in order*. **Off** = `colorRule.contents: 'slot'`: every saved Element and
    Component cell takes the Symbol's inks **by slot** — its ink *n* becomes the Symbol's ink *n*, wrapping when it has
    more inks than the strip (`engine/00-core.js` `slotInks` / `cellInks` / `symbolSlotOn`). A Component cell gets an
    effective colourway {slot inks, the Symbol's Paper} (`engine/09-symbol-render.js`), unless the cell has its own
    `cell.colourway` (Suggest's Recolour), which wins; an Element cell draws the slotted inks with no Paper of its own.
    Shading: the content's own moves onto the new colours (`shadesFollow`), and a Symbol ink shaded in the Symbol's
    Palette keeps that shade. Because it sits on the colour rule it travels wherever the Symbol's Palette does: the
    working Symbol, the library entry, its thumbnails, the Figure's Symbol level. Not yet: the Palette in context (one
    cell's content recoloured from the Symbol, *Apply to* this cell) — O-117. Test `scripts/test-fvs-symbol-palette-slot.mjs`.
- **No seams.** Cells never show a light line where they meet: nested Components'
  papers are painted first under all ink, and each cell's content and clip reach
  0.1% of the page past its border (the Component's own cells too), so neighbours
  overlap instead of touching. The content does so with *Clip to cell* on; the **papers always** (Oct 26, 2026 — Diego
  saw a 1 px line between every cell with Clip to cell off, on a 4:5 canvas whose cells sit on fractional pixels: two
  papers that only touch let the page show through the antialiased edge). A paper is flat colour, so the overlap
  changes no drawing; with Clip to cell off a cell on the grid's outer edge reaches that 0.1% into the margin.
  **What Clip to cell really does** (debugged Oct 26, 2026): it cuts each cell at its border pushed out by that 0.1 %,
  **and stretches the cell's ink to reach it** — about the cell centre, by the bleed over each side, so on a non-square
  cell unevenly (162 × 207: +1.67 % across, +1.30 % down) and inside a nested Component too. Every edge moves up to ~1 px
  (≈ 3.7 % of the pixels change on a full Symbol even when nothing overflows). The stretch is what hides the seams
  between inks that meet exactly on a border: cutting only brings them back (solid squares: 10–30 thousand light
  pixels; with Clip to cell off they are there today). Diego, Oct 26: keep it as it is (options left: exact inside with
  a 1.35 px overlap band at the edges, an even stretch on both axes). With *Stretch*, a polygon cell's content is centred on
  the cell's box, not its centroid (a hexagon cut by the margin stays covered).
- **Contain in a polygon cell** (Oct 5, 2026) fits the content inside the
  cell's SHAPE, not its bounding box: the real outline of a Seed (sampled along its path; a Component's
  frame) turned with the cell must lie inside the polygon. It only shrinks what would stick out — the
  requested size (the box's contain × the cell's Scale) if it already fits, else the largest that does
  (a square in a 216 × 187 hexagon: 137, was 187 and spilled into the neighbours; that spill, clipped,
  was the white diamonds at the hexagons' side corners). Anchor slides it towards its side as far as it
  stays inside. Cover / Stretch / Fixed still use the box (Clip to cell does the cut). Rect grids are
  unchanged; the classic hex Figures are byte-identical (their content already fit).

### 6a. Suggest — how the variations are made

- **What it draws from** (Diego, Oct 27, 2026 — *"leghiamo la generazione di varianti a quello che è nella symbol come
  elementi e componenti, quindi non richiamando altri elementi e componenti esterni"*): **Suggest and More like this use
  only the Symbol's own contents** — each distinct Component and each distinct Element its cells hold (an Element by
  its shape, settings, own inks / Paper / look), weighted by how many cells hold it (`symbolContentPool`,
  `cellContentKey`). Not a content: empty cells, a missing Component, the cells under a block, and the grid's
  placeholder triangles (a plain seed cell with no settings of its own). A variation **copies the cell a content came
  from** and changes only its turn and flip (and colourway, Recolour) — Cells (span), Fit, scale, padding and colour
  stay (`cellsFromCand` with the templates). **Held** in every variation (as locked cells): the empty cells, the cells
  under a block, a missing Component — a hole stays a hole — and, **with cells selected, every cell outside the
  selection** (only the selection varies; the selection stays after a variation is taken). An Element is analysed as a
  Component is (`analyseElementCell`: its 0..100 box on a clear 64-px canvas; its ink its own, or the Palette rule's for
  its first cell — so its colour score is an approximation). Recolour stays for Components only. With no content yet (an
  empty grid, the placeholders) Suggest uses the library pool — the 8 latest saved Components — as **Fill the grid**
  always does. With one content only the turns and flips vary (the hint says so). Test: `scripts/test-fvs-symbol-suggest.sh`.
- Each content (a pool Component, or an Element above) is rasterised once into an ink mask of its own tight
  frame (cached by name + save time), so any point of any turned/flipped placement
  can be asked "ink or paper?".
- The grid's real adjacencies: rect cells share a vertical/horizontal segment
  (bento spans included); polygon cells share an edge, including partial ones
  (Loom's triangular lattice offsets its rows) and curved borders made of many
  pieces (Radial). One pair per two neighbouring cells, with 10 sample points
  along the shared border, nudged into each side.
- A variation = per cell {content, turn, colourway}. Square Components in square-ish cells
  take any of the 8 turns/flips; otherwise only 0°/180° (± flip).
- Scores, weighted by the four sliders (Colour: §6b):
  - **Continuity** — the two sides of every shared border agree (ink meets ink
    counts most, paper meets paper a little, a mismatch costs);
  - **Balance** — ink spread evenly over a 3×3 split of the page, and each
    Component used as often as its weight;
  - **Surprise** — fewer identical neighbours.
- Generators: every Arrange rule but Random (Up / down only on a grid with triangles) with each cell's turn
  chosen for continuity; a beam search (width 4 — 2 on a large grid with Recolour) over content × turn, cell by
  cell, three times; a weighted mix with the same turn search, twice. More like this: 11 tries. Ranked, exact duplicates dropped, up to 12, deterministic per
  seed. The first is put on the sheet at once.
- **Variations (on the board)** (Oct 2026, §13) — Suggest's variations are sheets beside the Symbol on
  the Symbol board (`#board-variations`, `#fvs-sug-panel` inside it), three across at 260 board units,
  always shown; with none yet the sheet is a dashed placeholder (*Fill the grid with Suggest to see
  variations here*). The current one has the tool-colour outline. The score is in each variation's
  tooltip and accessible name ("Use variation 3: Continuity search · continuity 97% · colour 97%").
  Click one to take it; **More like this** re-draws 8–20% of the cells of the current Symbol and
  re-turns them — what it found shows on the sheet (it applies nothing by itself). Locked cells are
  always kept. (Oct 5 – Oct 11, 2026 a floatbar button, `#btn-sug-dock` with a count badge, opened them
  as a glass strip above the floatbar; before Oct 5 a pill top-centre over the sheet.)
- **Build a Figure from this Symbol — removed** (Oct 5, 2026, Diego). The floatbar button and
  its function are gone; a Figure whose first level is a Symbol adopted earlier still opens.
- On a grid whose cells don't share borders (Circular) continuity doesn't apply
  and the tooltip omits it. On hexagons/triangles a square Component is deformed
  into the cell, so continuity is an approximation.

### 6b. Colour — measured and generated (Oct 2, 2026)

FVS reads colour with `Organica.color` (`shared/color.js`: OKLCH, WCAG `contrast`,
`deltaE`, the 0–900 `scale` — the same steps TuneSutra shows). Colours stay plain hex
everywhere: a palette is a source, never a link, and saved work never changes on its own.
The order of the palette is the role (Base, Secondary, Accent…), as in TuneSutra.

- **Suggest measures colour.** The mask also keeps *which* ink each point is. On a shared
  edge the same colour on both sides counts fully, two distinct inks count half, and two
  inks too close to tell apart (ΔE under 6) count nothing. A fourth slider, **Colour**,
  scores the ink areas: a clear hierarchy (largest first, against the role shares
  51 / 31 / 18…), each ink spread over the page, neighbouring inks distinct. A variation's
  tooltip shows `continuity N% · colour N%`. With one ink in the pool nothing changes.
- **Colourways** (Component → Colourways → *Each component in its colourways*, since Oct 21, 2026; was the Rule section's
  button *Colourways of the selection*). Colour variants of every generated
  Component from the palette's main colours and their shade scales, by named
  schemes: **Roles** (and its turns), **Tonal** (steps of one colour on its step 100),
  **Tint ground** (paper = Base 100), **Dark ground** (paper = Base 900), **Accent** (Base
  everywhere, the Accent on the share of cells nearest its role share), **Pair** (the two
  mains furthest apart). Every result is *solved*: an ink under 3:1 on its paper moves
  along its own scale — hue kept — to the nearest step that reaches it; inks closer than
  ΔE 6 are moved apart; a scheme that cannot be solved is dropped. The gallery shows one
  candidate per colourway, each in its own colours (caption: scheme · contrast · ΔE). The
  first is the palette as it is. Picking one makes it the live palette; saving (also *Save
  all*) stores its colours. Editing the palette by hand turns the selected one into *Custom*.
- **Recolour cells (test)** in Suggest. Each pool Component offers up to three of its
  colourways (the ones that keep its number of inks and its colour rule) and the search
  picks Component × turn × colourway. A recoloured cell carries `colourway {colors, paper}`
  and shows "· recoloured" in Cell properties; choosing content again clears it. Off by
  default; a large grid searches a narrower beam.
- **Figure.** *Shuffle* / *Variations* no longer draw from a fixed list of inks: **Other
  hue** turns every ink by a harmony angle in OKLCH (±30°, ±60°, ±120°, 180°; a grey is
  given a hue), **Other colourway** applies one of the schemes above to the recipe's own
  palette, **Other colour rule** changes how the inks are spread. Two checks were added:
  *Inks read on the paper (3:1 or more)* and *Inks are distinct*. The form and the Ink field
  keep the recipe's other inks and its colour rule.
- **Limits.** Continuity samples a 64 px mask, so an anti-aliased edge pixel can be read as
  the neighbouring ink. The Colour hierarchy is by area, whatever colour is the largest — it
  does not ask that the *Base* be the largest. Recolour tends to converge on one tonal
  colourway (the same colour on every edge scores highest). Colourways are judged on the
  Component's own paper, not on the Symbol's.

---

### Triangle lattices, Empty cells, Orientation, Tier and Mirror (Sep 20, 2026)

- **Triangle grid** (its Symbol button was removed Oct 2, 2026 — use the Triangular generator; the Grid step's Triangle layouts remain): an exact triangular lattice of 2–8 rows
  (row *r* holds 2r+1 alternating up/down cells). Placement is centred on each cell's
  bounding box, not its centroid.
- **Empty** — a Choose-content tile that leaves the cell blank (a deliberate hole);
  the cell stays selectable and rules never fill it by accident.
- **Orientation rule** (Symbol → Rule): sets what *up* and *down* triangles hold —
  Filled or Empty. A filled down cell is turned 180° so it still fills its slot.
- **Grid step** gains **Triangle 2–4 rows**, **Tier** (one row of three triangles,
  up-down-up, forming a trapezoid) and **Tier ×2** (two tiers stacked, the stepped
  "tree" silhouette). Each cell holds the chosen Symbol; down cells are turned 180°.
- **Rotate figure** (0/90/180/270°) and **Mirror** (none / right edge / bottom edge /
  both) reflect the whole tiled figure over its own edge; the copy shares that edge.

Worked example — *Form-based Flexible Visual System, Triangle Symbol*: Element **Triangle**, Fill red →
Symbol **Triangle grid 2**, Rule **Orientation** (up Filled, down Empty) → the
Sierpinski triangle; Triangle grid 2 with the top cell Empty and down Filled → the
trapezoid; Triangle grid 4 → the finer lattice. Save each, then in Grid: **Tier ×2**
(repeated), **Tier** + Rotate 90° + Mirror right edge (mirrored over one axis, a
"bow tie"), **Tier** + Mirror bottom edge (a hexagon star).

### Figure recipes (Sep 20, 2026)

> The Figure **tab** this section and the next one described was retired in October 2026: the Figure step
> is the node graph (§12). What stays is the **recipe** — the graph compiles to recipe v2 and the pure
> `evalFigure` draws it (§12.1) — so its format is kept here.

A **figure** is one pipeline that does not mention a particular Seed:
**Seed → lattice → slot classes → rules (class → content + pose) → composition → transform.**

- **Slot classes** a rule can address: `class` (`up`/`down` on triangular lattices), `row`,
  `col`, `index`, `parity` (`odd`/`even` of column + row). Rules run in order; the last
  match wins.
- **Recipe v2** (`{tool:'fvs-recipe', version:2, element, levels, transform}`): the first
  level is a `component` (a 2×2 block from checkerboard / radial / pinwheel / mirror) or a
  `symbol` (a triangle or square lattice + rules); an optional second level is a `grid`
  (square n, triangle rows, Tier stack) that tiles the first. v1 recipes still load.
- **Presets**: 12 "Triangle" figures (3 assets × asset / repeated / mirrored one axis /
  two axes) and the 7 classic recipes, all as data. The suite checks that the classic
  ones give exactly the same drawing as their v1 form.
- **Checks** (read from the drawn result): numbers valid, every clip reference resolves,
  defs/metadata once, slot count, shapes drawn = filled slots × tiles × mirror copies,
  file size, mirror symmetry, figure box.
- **Reference image**: load a picture (crop it to one figure first); its shape is fitted to
  the figure's own box, shown as an overlay, and the checks add *silhouette overlap* and
  *proportions*. Photos of screens are often stretched, so a moderate overlap is normal.
- **Levels of levels**: any number (up to three) of grid levels can follow the first; each
  grid's finished figure — rotation and mirror included — becomes the tile of the next
  (`levels: [symbol, grid, grid, …]`, an optional `transform` per grid level, the recipe's own
  `transform` belongs to the last). A guard stops at 40 000 shapes
  (filled cells × tiles × mirror copies, multiplied through every Grid level): above that the
  recipe is refused with the exact count instead of drawing.
- **Hexagonal lattices** (`{type:'hexagon', rings:n}`): cells know their `ring` and `sector`;
  poses are multiples of 30° and `rotate: 'sector'` turns each cell by 60° × its sector
  (rosettes). Three presets.
- **Per-cell Seed settings**: `seed: 'live'` on a symbol level (or **Use Element** in Cell
  properties) freezes the Element step's own settings — extras, thickness — into each cell,
  instead of the plain default shape.
- **Limits**: the Figure form edits one or two grid levels (more are JSON-only); Grid
  lattices are square / triangle / tier (no hexagonal Grid yet).
### Working on the figure (Figure tab, Sep 21, 2026) — retired

The workspace described here (the pipeline cards, painting cells with tools 1–6, handles on the figure,
Shuffle / Variations / Lock, the Advanced form) was replaced by the Figure graph in October 2026
(§12.3); the code is in git history before the graph's merge, its reach checks (`ux12:*`) with it.

- An assistant can produce the recipe from an image: see `.claude/skills/fvs-figure-from-image`.

### 6c. Selection — a part of the Symbol and what it does (Oct 28, 2026; Zones Oct 27)

Diego, Oct 27, 2026: *"voglio poter dire ad un determinato gruppo di righe, colonne, celle selezionate di fare e di seguire
delle regole … in maniera super semplice"*. The first answer (**Zones**, Oct 27: ready-made zones, row / column handles,
zone cards, *Does* / *Follows*) was reviewed by Diego on Oct 28 — *"the zones proposed are so basic that they add no
value … selection will be made only by the users with click or drag"* — and replaced by the **Selection** (plan
`/Users/diego/.claude/plans/my-feedback-and-fix-encapsulated-lobster.md`). The engine of Oct 27 stays.

- **Picking** — only by hand: click, drag (marquee), ⌘ / Shift add or remove; **⌘A** every cell; **Esc** closes the
  section, a second Esc drops the selection. No handles, no ready-made parts, no Select buttons.
- **The box** (`fvs/js/11-selection-ui.js`; Diego, Oct 28 — after a reference of labelled pills wired to their targets): a
  selection gets a pill in the sheet's left margin — the items' thumbnails (three dots when it has none) · its name
  (*6 cells* / the saved name) · what it does (*Checkerboard*, *p4m*, *Drop here*) — with a port dot on its right edge and
  a wire to the selection, ending in a ringed dot on the selection's left edge, level with the last picked cell (the node
  board's `.nc-port__dot` / `.nc-wire`; the pill geometry of `.nc-node--pill`, local). The pill of the selection on show is
  its **drop target**: rail drags onto it become items A, B, C…; a click opens the **Selection** section. Pills stack down
  the margin in the order of their cells and never overlap, drawn at screen size at any zoom. The selection on show is in
  the content colour; saved ones grey (`--mid`: a quieter border and name, the wire and end dot faded), a click opens them again.
  **Since Dec 6, 2026 only saved selections keep a pill** — the selection on show has the bar below, and its own
  pill, wire and drop target are gone.
- **The selection bar** (Dec 6, 2026 — Diego: the pill was hidden by other sheets and hard to read; mockup
  `explorations/selection-bar/`, ledger O-151…O-157): one `.org-floatbar` (`#fvs-selbar`, `role="toolbar"` *Selection:
  ‹word›*), a child of `<body>`, made once and updated in place (`syncSelBar`), placed at screen size right above the
  selection's box on screen — below it when there is no room — clear of the Steps bar, the rail, the panel and the bottom
  floatbar, hidden while the selection is out of view (`placeSelBar`, one frame; pan, zoom, the rail and `resize` call it).
  Shown on the Symbol step only, not in Symbol edit, edit in context or the Library view. It reads: the kind (icon + word —
  *‹n› cells* / the saved name · *Tape* · *Photo or SVG* · *Free layer* · *‹n› layers*) · that kind's actions · **More**.
  Cells: **Content** (opens the Library rail — content comes from there) · **Arrange** (opens the section at its tiles;
  waits for 2 items) · **Rotate** (one step clockwise) · **Lock**. A Tape: **Tape mode** Cut · Cut out · Ink · Bring
  forward · Send backward. A photo: the order pair. A free Element / Component, or several free layers: the order pair ·
  Back to the grid. Every button presses the panel's own control (one behaviour, two places) and reads its state from it.
  No Rule (O-151). A selection that mixes grid cells and free layers counts as cells.
- **Drop on the selection** (Dec 6, 2026, O-157): a rail Element / Component dropped on a **selected grid cell** of a
  selection of 2+ grid cells goes to the whole selection — as the next item (A, B, C…), the label under the dragged tile
  *Fill ‹n› cells · ⌥ this cell only*, or *Add as ‹B› · ‹n› cells · ⌥ this cell only* when it already has items; every
  selected cell lights. **⌥** (pressed or let go mid-drag, no move needed) or a cell outside the selection: that cell only,
  *Fill this cell*. A Symbol or an asset, a free layer, a single selected cell, Compose and Component Edit drop on the cell as
  before. The bar lets a rail drag through (`body.is-rail-dragging`).
- **The section** (only while open — from the bar's **More** since Dec 6, 2026, the dot before; since Dec 6 the **first block
  of the Symbol panel**): the header — "N cells" or the saved name — with **Lock** (the cells are
  locked: rules and Suggest leave them) · **Save selection…** (bookmark) · **Clear** (eraser: the cells empty) · for a
  saved one **Rename** and **Delete** (armed; the cells keep what they hold). **Since Dec 6, 2026 (the More cleanup, O-159…O-166)** the section shows only what
  the picked kind can use:
  - **Grid cells**: header Lock cells · Detach · Save selection… · Save as asset… · **Clear ‹n› cells** (the grid cells
    only) · for a saved one Rename · Delete; then Content · Arrange · Scale · Padding · the icon row (Rotation · Flip, and
    Bring forward / Send backward **only with Overlap > 0 or a span**, where the order changes something). A mixed
    selection counts as cells: Clear empties its grid cells, its free layers stay.
  - **Free layers only**: header **Lock free layer(s)** · Back to the grid (a free Element / Component only — **hidden**
    for a Tape or a photo, in the panel and the bar) · Save as asset… (not with a Tape) · **Delete free layer** /
    *Delete ‹n› free layers* (`#btn-sel-delete-free`, armed; deletes the unlocked ones, ends the selection, ⌘Z restores;
    all locked: off, hint *Locked free layers stay: unlock to delete.*). No Save selection (a selection is grid places), no
    Clear. Then **Place** (X · Y · Width · Height · Rotation) · Bring forward / Send backward (kept: the bar and ⌥↑ / ⌥↓
    press them) · Flip (a free Element / Component only — hidden for a Tape or a photo) · then the kind's own block:
    **Tape** (Mode, Pattern rows) or **Photo** (Look, Replace photo or SVG…).
  - **A rail drop of what the selection already holds** (the same Element / Component by library name, any pose —
    `selectionHas`) adds nothing; the drag label says *Already ‹A› · ⌥ this cell only*.

  The sub-blocks below are the grid cells' (each with its history):
  - **Content** (shown once there are items): the items **A, B, C…** — Elements / Components dragged from the Library rail
    onto the selection (the box until Dec 6, 2026); reorder (earlier) and remove. No Choose content button and no empty-state text here (Diego, Oct 28);
    a double-click on a selected cell still opens Choose content for the whole selection.
  - **Arrange** (with 2 items or more): tiles, each the selection's own cells drawn small, in ink tints, lettered — click
    applies, hover shows the letters on the canvas. Checkerboard (over N: A B C / B C A) · Rows · Columns · Diagonal ·
    2 × 2 blocks · Rings · Sectors · Wave · Random · **Rhythm** along Reading · Snake · Spiral · Diagonal · Rings, with a
    **Sequence** (A B C · A B B · A A B B · A B C B). Read from the selection itself: its first column / row start on A,
    its centre is the centre (`engine/11-zones` `arrangeLetters`, `arrange.local`).
  - **Transform**: Rotation · Flip · Scale (the Cell properties rows, moved here); a Component turns and flips when it
    takes One cell (*To rotate or flip a Component, set Cells to One cell* when it spans several).
  - **Rule**: None · a Symbol rule (the Rule block lives here, without Apply / Reset) · **Symmetry** (12 wallpaper groups,
    rosettes) · **Continuity** · **Field** (gradient, centre, rings, noise, a photo). Rhythm moved to Arrange (it takes the items).
  - **Cells**: Cells (One cell · In proportion · Its grid size) · Padding.
  - Left out of the Symbol step (still reachable): Fit / Anchor (floatbar), Colour, Shape (Use Element / Default), Cover
    axis — O-79 asks whether any comes back.
- **The model**: a selection before Save is a draft (`state.selDraft = {fill, rule}`) applied to the picked cells and kept
  in them; a **saved selection** is `{ name, when, fill, rule, off }` in `state.symbolZones` (`entry.zones`, the key of
  Oct 27; the Zones of Oct 27 — `{when, do}`, never pushed — are dropped on load, their effect already in the cells). `when` = `whenFromCells` — the named selector that takes exactly those cells
  (a whole column stays a column on a bigger grid); `fill` = `{arrange}` · `{content}` · `{empty}`, `rule` =
  `{symbolRule}` · `{follow}`. Saved selections apply again after every grid rebuild (`applySelectionsNow`); the
  Symbol's undo (⌘Z) counts them. One evaluator, `applyZones`, for these and the Figure's region rules.
- **Selectors** (`when`): the Figure's keys (`row`, `col`, `index`, `parity`, `class`, `ring`, `sector`, `at`) + named
  selectors — `{sel: row | col | ring | sector, k}` (k < 0 from the end), `border` (`depth`), `centre` (`size`),
  `quadrant`, `diagonal`, `every` (`by`, `n`, `phase`), `all`, `not`. Rings / sectors of Radial grids are derived.
- **Generators** (`ZONE_FOLLOW`): Symmetry (`engine/03-symmetry.js`: the 12 wallpaper groups of the square lattice by
  union-find orbits with poses, axis cells flagged; rosettes C m / D m on any grid — the hexagonal groups p3 … p6m are
  rosettes only), Continuity (beam search on shared edges, `pairScore`), Field (`engine/03-drive.js`), Rhythm (walks).
- **Suggest**: a saved selection holds its cells; the **selection on show is open** — `suggestZoned` proposes contents,
  pose rules and every generator that applies, picks twelve by **MMR** (λ from **Surprise**) and names what the selection
  got (*Selection: p4m*); clicking a variation while the section is open gives the selection that content / rule. No
  selection: Suggest works on the Symbol's own contents as before. **Use generated components** as on Oct 27.
- **A saved Symbol** dragged from the rail onto a cell is pasted from it (its 4 central cells there, the rest cut at the
  edge — Compose's `symbolPastePlan`); a click on it still opens it.
- **Tests**: `test-fvs-selection` (45 since the More cleanup — Clear on grid cells only, the order row, a duplicate drop;
  the free-layer side in `test-fvs-tape`, 65: Delete free layer armed + ⌘Z, no Save / asset / Clear / Flip / Back to the
  grid; 35 before; since Dec 6 the bar — no pill for the selection on show, its place, its name, the
  section first — instead of the dot and its drop target; Arrange letters and phase, Save + resize, Suggest holds, Lock,
  Clear, Delete armed, paste, Esc, ⌘A, ⌘Z), `test-fvs-zones` (25, the engine), `test-fvs-symmetry`, `-continuity`,
  `-drive`, `-generated` — in `test-fvs.sh` and the pre-commit hook. Not yet in the rule atlas.

### 6d. Drawing the Symbol — Brush, letters, Assets, Suggest on the Variations sheet (Oct 28, 2026)

Diego, after the `explorations/asset-learn/` test (*"il modello di interazione … è ottimo e semplice e vorrei tenerlo e
integrarlo a FVS"*), plan `/Users/diego/.claude/plans/my-feedback-and-fix-encapsulated-lobster.md` Phase B.

- **The Library rail is the content picker.** It opens by default (§7). ~~On the Symbol step its first group, **Element**, is
  the Element on the Element step in its 7 poses~~ — **gone the same day** (Diego: *"non è necessario portare tutti gli
  element nel library rail ma solo quello salvato"*): the rail shows the saved Elements; a turn or a flip is a click again
  on a cell with the Brush. **Nothing saved yet** (Oct 29, 2026 — Diego: *"bring the basic element 1 only in the library rail
  as default"*): on the Symbol step the Elements group holds one tile, the Element on the Element step as it is, by its
  board name (*Element 1*…; kind `pose`, `liveElementName`), what the Brush takes by default; it goes once an Element is saved. **Choose content no
  longer opens on the Symbol step**: a click on a selected cell keeps the selection (`SYMBOL_CELLS` has no `choose`, its
  Choose… button is hidden). The window stays for Figure Compose and Component Edit.
- **Brush** (`15-export-library-view.js`, `rt.brush`) — **a mode in the bar** since Oct 28, 2026 (Diego: *"una modalità
  brush sulla floatbar centrale in basso … così è nascosto"*): the Symbol bar opens with a **Tool** group (after the *Board* group — New symbol · Save to library — since Dec 3, 2026), **Select (V)** ·
  **Brush (B)** (`btn-symbol-mode-select` / `-brush`, icons `pointer` / `brush`, one pressed at a time). **Select**
  (default): a click on a cell always selects; a click on a rail tile puts it in the selected cells (`railUse`). **Brush**
  (`setBrushMode`): turned on with nothing taken it takes the selected cell's Component, else the newest saved Element, else
  the Element as it is (`brushFromSelection`); a mouse click on an Element, a pose, a Component or an Asset tile takes it — the tile ringed
  (`.is-brush`), its drawing in the button (`#symbol-brush-thumb`, aria-label *Brush: name (B)*), the sheet's cursor a
  crosshair, the rail's note says what to do. A click or a drag over the cells places it (a capture `mousedown` on
  `#symbol-frame`: no marquee, no selection; ⌘ / Shift-click still selects); a click on a cell that already holds it
  walks its 8 poses (0 → 90 → 180 → 270, then flipped H, the same four, then back); a drag over cells holding it leaves
  their turn; a locked cell stays. **Select**, **V**, **Esc** or leaving the Symbol step puts it down (a dialog's, a
  popover's or a field's Esc stays theirs). **Enter** on a tile still places it in the selected cells. A Symbol is never
  a Brush (it is dragged and pasted). Each stroke is one ⌘Z step (the Symbol board keeps an edit once it settles).
- **Show letters** (floatbar View, `fvs-letters`): one letter per content on the whole Symbol — a Component by name, an
  Element by its settings, whatever the turn (`contentKey`, `symbolLetterKeys`, `engine/11-symbol-ui.js`). The order is
  kept as cells are painted (`rt.letterKeys`: the letters shown before, minus what is gone, then new contents in reading
  order). The Selection's items and Arrange take the same letters (`poolLetters`, `11-selection-ui.js`): an item not yet
  on the Symbol gets the next one. Screen only (`symbolLettersSVG`, the `.fvs-sel-letter` overlay), never exported; off
  by default (`state.symbolView.letters` absent = off, so the regression's default case stays).
- **Reset cell sizes** (Oct 29, 2026 — Diego: *"con un click si possono riportare le dimensioni delle celle a quella
  originale"*): a `.mini-btn` in the Symbol grid section, disabled until a border is dragged. The first drag keeps the
  sizes it changed on the grid itself (`grid.trackOrigin`: the tracks, the rectangular generator's col / row weights, Square
  cells on or off — saved with the Symbol); one click puts them all back (`resetSymbolTrackSizes`), Square cells on again if
  a drag had turned it off, one ⌘Z step. A new grid (Columns, Rows, a generator) starts fresh. Component Edit keeps its
  *Even tracks*. Found on the way: `hooks.syncSquareCellsUI` was a getter that called the function, so a border drag with
  Square cells on threw (`08-symbol-grid.js`).
- **Assets** (Diego: *"un subset selezionato come pattern, da salvare e riusare … nella gallery e anche nella library"*):
  **Save as asset…** in the Selection section keeps the selected cells as a pattern — a Symbol entry whose other cells
  are empty + `asset: { idxs }` (`buildAssetEntry`), in its own store `Organica.presetStore('fvs-assets')`
  (`ASSET_LIBRARY`, cloud-synced). Listed in the rail's **Assets** group and in the Library view (filter *Assets*: Rename ·
  Duplicate · SVG · PNG · Delete); its picture is cropped to its cells (`assetThumbSVG`). Placed **from a cell** — its
  top-left cell there (`assetPastePlan`): dragged onto a cell, Enter from the first selected cell, or stamped with the
  Brush (a click, not a drag); past the grid's edge it is cut, a locked cell stays.
- **Removed from the Symbol step, Oct 29, 2026** (Diego: *"visto che i risultati prodotti sono scadenti eliminiamo variations
  con suggest da symbol. lo sposteremo in figure ma dopo non ora"*): the Variations sheet is off the Symbol board
  (`#board-variations` hidden, no sheet added, `18-step-boards.js`) and Suggest's controls with it. The engine stays —
  `10-suggest.js` (`runSuggest`, the gallery, the double-click to a new Symbol), `engine/10-suggest.js`, `suggestZoned` —
  for the Figure later. **Fill the grid** fills an empty grid with **Arrange** now, not Suggest (Diego, Oct 29: *"Sì, usa
  Arrange"*; `fillSymbolCells`). What it was:
- ~~**Suggest and Variations as one**~~ (Diego: *"Variations e Suggest devono convergere ed essere semplificate"*): Suggest's
  controls — **Suggest**, **Surprise**, *Use generated components*, the hint — sit on the Variations sheet after its name
  (`.fvs-sug-bar`, at screen size like the name); the panel's Suggest section is hidden (it keeps the Fill mode and
  Arrange controls the code reads). Seed, More like this and Recolour (test) are gone from the screen: every Suggest takes
  the next seed (the first is the field's, so a run repeats) and gives new variations — after a pick too (Diego, Oct 28,
  2026: *"niente più varianti simili dopo una scelta"*; More like this is off the screen). Each variation is the Symbol **with its own cells**, half its width, two per
  row (the 3 × 3 repeat of the same day is gone — Diego: *"le varianti devono essere dello stesso numero di celle del
  symbol non più grandi"*). **Variations of a selection** (Oct 29, 2026 — Diego: *"al momento sono tutte uguali"*: six of 36 cells selected, each
  variation changed 3–6 of them): on the Variations sheet the cells outside the selection are veiled (`.fvs-sug-veil`,
  the paper at 72 %, screen only), the hint says *Esc, then Suggest, for the whole Symbol*. **Your Symbol stays** (Oct 28, 2026 — Diego: *"per non perdere la versione creata da me quando clicco due volte su una
  variante crea un nuovo symbol sotto modificabile"*): Suggest puts nothing on the Symbol (only Fill the grid, on an empty
  grid, takes the first — `runSuggest(…, fill)`); a click on a variation puts it on the Symbol (after a double-click's
  time, 220 ms; Enter at once); a **double-click** keeps the Symbol as it is and makes the variation a **new Symbol below**,
  edited, the Variations kept (`hooks.symbolFromVariation` → the Symbol board's `add(cells)`, `18-step-boards.js`).
  **Variations that differ** (Oct 28, 2026, Diego saw *"9 variations tutte
  uguali"*): while the Symbol is still a variation Suggest put there (applied or picked, no setting edited since), the next
  Suggest draws from the contents it had (`rt.sugSource`) — before, a variation that used fewer contents narrowed every
  later run down to one; More like this (code only now) re-draws at least one free cell and, when fewer than 4 differ, a
  fresh Suggest runs instead (applying nothing); the Symbol as it is and duplicates never show.
- **The steps** have their own bar at the top (`#fvs-stepbar`, `.org-floatbar--top` in `shared/floatbar.css`, closes
  O-63); `placeStepNav` is gone and the left dock holds the rail or the node bar only. The board's fit clears the top bar
  (`fitInset`, `16-board.js`).
- **Tests**: `scripts/test-fvs-brush.sh` (41: rail open, poses, no Choose content, Select · Brush / V / B, Brush pick / place / 8 poses / drag /
  locked / Esc / Enter / Symbol never / leaving the step, Show letters, Assets save / crop / store / Enter / stamp / cut /
  Library / Delete); `test-fvs-symbol-suggest.sh` (+6: on the sheet, only three controls, 3 × 3, next seed, new
  variations, more like the picked one). In `test-fvs.sh` and the pre-commit hook.
- **Not done**: Neighbours (the asset-learn page's adjacency rule) is not in the engine (Diego: use what is there); an
  Asset keeps its cells, not a rule that repeats it; the Brush has no touch path (B / V are its keys).

## 6a. Layer roles: Mask / Subtraction mask / Pattern

A layer's **role icon** (on its row) sets how it acts on the **layers below** it:

- **Filled** (solid disc) — the layer paints its own ink (default).
- **Subtraction mask** (striped disc) — keeps the layers below only inside the layer's shape.
- **Mask** (square with a hole) — cuts the layer's shape out of every layer below it.
- **Pattern** (diagonal hatch, Oct 3, 2026) — a mask made of the pattern: its lines / dots are
  **cut out of every layer below** (real transparency — the Paper and its texture show through).
  It uses the Element's pattern settings (Look & place) and has no ink; its card hides Style, and
  its Seed is ignored. Its X / Y / Size / Rot move, scale and rotate the pattern. SVG: a `<mask>`
  (white, pattern in black); canvas: `destination-out`. **Cut out** (Dec 5, 2026, O-134): turned round — the layer's
  shape is the hole and the lines keep what is below (no shape of its own: the whole box). **Own pattern** (O-135): this
  layer keeps its own pattern settings instead of the Element's (`look.ownPattern`; without the flag stray keys are
  ignored).

It works in every step (Component, Symbol, Grid, export) because it is the layer stack itself.
The old Element **Content** section (and before it, *Pick underlying component…*) was removed
on Sep 28, 2026 — the role now lives only on the row.

### 6e. Edit in context — a cell's Element edited in the Symbol (Nov 30, 2026)

Plan and owner decisions: [`FVS-IN-CONTEXT.md`](FVS-IN-CONTEXT.md). Code: `fvs/js/11-symbol-edit.js`; test
`scripts/test-fvs-symbol-in-context.mjs` (`symbol-in-context` in `test-fvs.sh`).

- **Enter**: a double press on a Symbol cell holding an Element (`source: 'seed'`) or an empty one
  (`bindSymbolCanvasSelection`'s mouseup, `e.detail === 2` — the first click redraws the sheet, so no `dblclick` reaches it).
  A locked cell does not open. Component cells: step 2 of the plan.
- **While it lasts** (`rt.symbolEdit`, run time only): the other cells dim (`--dim-opacity`), the cell gets an ink outline,
  guides / % labels / the selection's dot hide; the panel is the Element block narrowed as Component Edit's *Edit shape…*
  (`.is-ce-shaping`) under a state line *‹name› · editing — Esc or click outside to finish*; the floatbar shows **Done**
  (`#fb-symbol-edit-actions`). Every Element-panel edit writes the cell (`seedParams`, `ownAppearance`) and redraws it.
  The other cells draw with the stashed look (`live.appearanceOverride`). The Symbol's Undo and Delete wait.
- **Exit**: Done, Esc, a press on the sheet outside the cell, another step. The panel goes back to the Element step's
  Element (stashed on entry; the Element board never snaps on the Symbol step), and the edited cell is let go — no
  selection, the Symbol's own panel (Diego, Dec 1, 2026: the column is the Element's only while an Element cell is
  selected or edited; it stayed selected before, so the Element panel stayed). A selected Component's panel (soft mode)
  also ends with the step. A cell that changed is kept in the Element
  library: `‹the Element it came from›′` (`cell.elementName`, set by `railPatch`), or — on the next edit of the same cell —
  the entry its last edit made (`cell.elementMadeHere`), unless a Paper uses it. Notice: *Saved to the Library as ‹name›*.
  An empty cell starts from the Element step's Element.
- **A Component cell** (step 2): its saved entry is copied into a working copy that draws under its own name
  (`engine/07-library.js` `setEditComponent` — peek / read hand it out, write never stores it), so every cell of the
  Symbol that draws it shows the edit live. Its cells take presses on the sheet (`.sce-inner`, an overlay under the
  Symbol cell's own transform; ⌘ / Shift adds); the panel is Component Edit's Cell properties on the picked cells
  (`cellPropsHTML('sce-', { component: true })`, no Bring forward / Send backward) and, below them, the Element panel on
  the picked cell's own shape — at once on the pick (Diego, Dec 1, 2026: a picked element opens the Element column; until
  then it took **Edit shape…**, now hidden here). A Repeat cell draws as
  Contain while it lasts (O3). The Symbol's Palette and shading hide meanwhile. On exit a changed Component is saved as
  `‹name› ′` (or, again, the entry this Symbol's last edit made while `componentUsage` finds it only in this Symbol's
  cells) and every cell of this Symbol that drew the old one draws it; other Symbols keep the original. Notice: *Saved to
  the Library as ‹name›; this Symbol uses it now*. Not yet: a cell set to a block (span) or Match cell gives no cell
  presses; the inner cells are pointer-only (as Component Edit's). The page closing mid-edit ends it as Done does.
- **Look** (step 3), in the Selection section after Transform: **Style** (As drawn · Fill · Stroke; *Mixed* on a mixed
  selection) and **Stroke width** on the selected Element and Component cells — `cell.appearancePatch`, drawn over the
  content's own look, never in the library; *As drawn* takes it off. **Edit shape…** opens the one selected cell in
  context (where the Shape sliders are). Not built: per-cell Gradient & Shadow (the shading belongs to a palette ink,
  not to a cell) and Shape sliders without the mode (the Shape section is written per seed type, not from data) — see
  the plan.
- **The Element panel on the selection** (Diego, Nov 30, 2026: *"porta i controlli proprio come li abbiamo su element"*):
  selected cells that all hold an Element (none locked) bring the Element panel **after a double press on one of them**
  (Diego, Dec 1, 2026: *"la colonna element si attiva solo al doppio click sulla cella o celle"* — a plain selection keeps
  the Symbol's own panel; `symbolDoublePress` arms `rt.symbolBindArm`, a new selection disarms it; a double press on a
  single cell is edit in context) — Shape · Look & place, narrowed as
  *Edit shape…*'s — above the Symbol's own sections, with no dim and no Done, and a line naming them (*‹name› · n
  cells*, or *n cells selected* when they hold different Elements). The first cell's settings show; an edit changes only
  what was touched, on every selected cell (`rt.symbolBind`, `bindEdit` — a diff of the panel before / after). Above it,
  the cells' **Palette** (see *Colours in context* below): their colours, each with its Gradient + Shadow, by slot on every
  selected cell. Nothing goes to the library. The panel goes back to the Element step's Element
  when the selection is no longer that, the in-context mode opens, or the step changes (`unbindSelection`, also from
  `setTier`). The Look group's Style rows hide meanwhile (the Element panel's own Style shows).
- **Colours in context** (Diego, Dec 2, 2026 — O-117; `docs/FVS-SYMBOL-CONTROL.md` §4): every in-context session shows
  the **Palette** section where the Element step has it (Diego, Dec 2, 2026: *"la colonna di destra deve essere identica a
  quella di element"* — only the edit's own controls, the state line and Apply to, on top; the Layers whole, as on the
  Element step): `#palette-section`'s strip (`#fvs-palette`) and `#fvs-shade` take the cell's options while the session
  lasts (`#panel.is-cell-colours`; `endCellPalette` → `buildPalette`; a rebuild meanwhile stays the cell's), Colour by and
  Paper (the Symbol's) step back; a layer added there takes its new colour in the content, never the Symbol's Palette
  (`hooks.layerInkInContext`, 07-library `addLayer`). It shows the content's colours (their number fixed), each with its Gradient + Shadow (the kit's editor, *Use on every
  colour*, *Save as palette…*). The colours go where the shape goes: an Element in context → its cell (+ Apply to) and,
  on Done, the library (`‹name› ′`, with its shading — `keepInLibrary` swaps the inks, shades and Paper around the save);
  Element cells selected → their own copies, by slot; a Component → its working copy (`E.work.colors / inkShades`), kept
  as `‹name› ′` for the cells Apply to names. **A selection of different contents** (Elements and Components mixed)
  opens only the strip after a double press (`rt.symbolRecolour`, state line *‹n› cells · colours*): every selected cell
  takes colour n in place of its own colour n (Element cells their copies; each Component a `colourway` with `shades`
  while it lasts, then `‹name› ′` when the selection ends). A cell whose colours were set here carries
  **`cell.colorsSet`**: it draws them whatever Colour by and Keep own colours say (`cellOwnInks`, `cellInks`, the
  Component branch of `buildSymbolItems`); absent = byte-identical. The reset (*Use its own colours* / *Use their own
  colours*, or *Use the Symbol’s colours* with Keep own colours off) takes the flag off. Test
  `scripts/test-fvs-symbol-cell-colour.mjs` (24).
- **The Component panel on the selection** (Diego, Nov 30, 2026: *"lo stesso anche per il component quando lo
  seleziono"*): selected cells that all draw the same Component (none locked) open its in-context panel **after a double press on one
  of them** (Diego, Dec 1, 2026: *"Sì, anche Component"* — a plain selection keeps the Symbol's own panel; one cell
  double-pressed is edit in context with dim and Done) —
  its cells pickable on the sheet, Cell properties, Edit shape… — with no dim and no Done (`rt.symbolEdit.soft`). It
  ends when the selection changes (a press elsewhere goes on selecting) or on another step — the keys stay the
  selection's (Esc closes its section, ⌘Z its Undo); a changed Component is kept as `‹name› ′` and this Symbol's cells repointed, as on Done. Look ›
  Edit shape… turns it into the full mode (dim, Done).

- **Apply to** (Diego, Dec 1, 2026: *"posso scegliere se quella modifica è solo su quella cella, sulla selezione di celle o
  su tutte"* — it replaces owner decision 4 of `docs/FVS-IN-CONTEXT.md`, where every cell of this Symbol switched): a
  `seg-ctrl` under the state line — **This cell** (default) · **Selection** (only when the panel opened on several cells,
  and then the default) · **Every use** (every cell of this Symbol with that Element / Component; `aria-label` names it).
  It can change while editing and the preview follows. An Element: the other targets take the edited cell's shape and
  look (`spreadElement`; the cells left out go back to how they were — `X.orig`), and on Done share its library name; the
  entry this Symbol made is overwritten only on Every use. A Component: the targets draw the working copy under
  `E.tmp` — the entry itself when every cell using it is a target and nothing outside this Symbol uses it, else the
  name reserved on entry (‹name› ′) — and only they move to it on Done (`retargetComponent`, `keepComponent`); an edit
  that changed nothing puts every cell back. Several Element cells (the double press): what was touched is kept per
  key (`B.tSp` / `B.tApp`) and replayed from each cell's own original, so a cell that joins later takes it all. Other
  Symbols never change. Run time only — not remembered between edits. Test: `test-fvs-symbol-in-context.mjs`.

### 6f. Front / back — a cell's own order (Dec 1, 2026)

Where the contents of two Symbol cells overlap (Overlap above 0, Fixed / Cover / a Scale above 1 with Clip to cell off,
a span) the later cell in reading order is on top — unless a cell has an **own order**. **Selection › Transform › Bring
forward · Send backward** (arrow icons, ⌥↑ / ⌥↓, shortcut list *Symbol: bring forward / send backward*) put the selected
cells over (under) every other drawn cell, as Component Edit does: the same `planCellOrder` / `applyCellOrder` /
`cellOrderState` (`engine/04-appearance.js`) serve both steps. `cell.z` (higher on top, 0 = no key); several selected
keep their order among themselves; a locked cell keeps its own; empty cells and the cells a span covers take no part.
Undo: a settled edit (⌘Z).
- **Drawing**: `buildSymbolItems` ends with `withCellOrder` — a stable sort by (`z`, reading order), after Shared cells
  has chosen (Drawn by keeps the reading order — Q1). With no `z` the list is the same object: byte-identical drawings.
  The SVG and the canvas both walk the list, and the click follows the paint order.
- **Blend**: Paper under keeps every Paper under every ink (the order sorts the inks; the hint says so when the Symbol
  holds a Component); Normal / Shared cells: no hint; **Multiply**: both buttons off and the hint says why (the order
  changes nothing).
- **Layers**: with any own order a layered Component is drawn cell by cell (its layers together) instead of layer by layer
  across the Symbol (`ownOrder` in `symbolSVGFromItems` / `drawSymbolCanvas`).
- **Suggest** keeps the order **by place** (`cellsFromCand`: a rebuilt cell takes the previous cell's `z` there — Q2, to
  be tried by hand). A grid change copies whole cells, so the order repeats with the motif.
- Hard edit in context hides the row; plan and open questions: `docs/FVS-SYMBOL-CONTROL.md` §1. Test
  `scripts/test-fvs-symbol-order.mjs`.

### 6g. Fit, Anchor and Clip to cell on the selection (Dec 1, 2026)

Diego: *"il clip to cell individuale o sulla selezione, quindi funziona su tutto solo se seleziono tutto. lo stesso per
stretch, fixed etc"* (plan `docs/FVS-SYMBOL-CONTROL.md` §2, Q1–Q7). The floatbar's **Fit** buttons, **Anchor** and **Clip to
cell** act on the **selected cells only**: with nothing selected they are off, their `aria-label` saying *‹name› — select
cells first (⌘A selects every cell)*; ⌘A makes them act on every cell (`fitTargetIndices`, `fitTargetWrite`). The same
rule in Figure Compose (which gets ⌘A) and Component Edit (`ceTargets`).
- **Clip to cell per cell**: `cell.clip` (`true` / `false`; absent = the Symbol's `state.symbolClipEnabled`, which stays the
  hidden default — a saved Symbol's `clipEnabled`, a new polygon grid's on). One reader, `cellClips(cell)`
  (`engine/08-symbol-grid.js`); the drawers take the clip **and** the anti-seam bleed per cell (`bleedOf(it)` in
  `symbolSVGFromItems` / `drawSymbolCanvas`); the overflow and Cover outlines and the overflow note read the cell. No
  `cell.clip` anywhere = byte-identical drawings.
- **The button** (`12-shell.js` `syncSymbolViewUI`): pressed when every selected cell with content clips, `aria-pressed=
  "mixed"` when some do (shared `floatbar.css`: the full glyph, no wash), off with nothing selected; a press writes
  `clip: !allClip` on the selection (from mixed: every one on).
- **Overlap** above 0 turns off only the Symbol's value; cells clipped by hand keep it, and Overlap & blend says *Clip to
  cell is on for ‹n› cells — Overlap stops at their edge*.
- Test `scripts/test-fvs-symbol-clip.mjs`.
- **Overlap & blend on the selection** (Dec 2, 2026 — Diego: *"Quando nessuna cella è selezionata funziona su tutto il
  symbol, quando una o più celle sono selezionate solo sulle celle"*). Unlike Fit and Clip, the section still acts on the
  whole Symbol with nothing selected (`state.symbolOverlap`); with cells selected it writes `cell.overlap` / `cell.blend`
  on them (absent = the Symbol's; engine `cellOverlap`, `cellLook`, `overlapGrowth(cell)`; both drawers read the look per
  item). The h3 hint names *‹n› selected cells*; values that differ read *Mixed*; *Use the Symbol’s overlap & blend*
  removes both keys. Targets: the selected grid cells that hold something, not locked, not free layers. Whole-Symbol only:
  Shared cells and Drawn by (under Shared cells a cell's own Blend waits), Overlap on aligned Components. Overlap on a
  selection turns off the cells' Clip only where it came from the Symbol's default. Test
  `scripts/test-fvs-symbol-overlap-selection.mjs` (17).

### 6h. Free layers — Detach from the grid (Dec 1, 2026)

Plan and decisions: `docs/FVS-SYMBOL-CONTROL.md` §3. A **free layer** is a content off the grid: placed anywhere on the
sheet, any size, any turn, over or under the cells.

- **Model**: a cell at the tail of `state.symbolCells`, after the grid's places, with `free: { x, y, w, h, from }` in
  fractions of the sheet (x, y the centre; w, h the size of the content's own frame — 100 × 100 for an Element, the
  Component's frame for a Component; `from` the cell it left). Its turn is the cell's `rotation`, its flips the cell's.
  Being a cell, it travels with every copy of the cells: the working Symbol, Undo, the library entry, the Figure's sealed
  Symbol level, the `.fvs` file. Helpers in `engine/08-symbol-grid.js`: `isFreeCell`, `freeTail`, `gridPart`, `keepFree`.
- **Drawing** (`engine/09-symbol-render.js`): `buildSymbolItems` places it from `freeBox` (its frame stretched onto its box),
  with no Fit, Anchor, Padding, span, Overlap growth or Clip to cell; the margin clips it as any content; `z` orders it
  with the cells (a new free layer goes on top). In the SVG it has a click area of its own (a turned rect).
- **What leaves it alone**: a grid change (`carrySymbolCells` keeps the tail as it is, once), Arrange, Suggest (searches
  the grid's cells, puts the tail back in every variation), the Zones and the Figure's rules (`applyZones`). **Clear**
  takes the free layers away with the contents.
- **Selection › Transform**: **Detach** (`detachCells`: the selected cells' contents become free layers where they are
  drawn — same place, size, turn, flips — on top; their cells are left empty; locked and empty cells stay) and **Back to
  the grid** (`attachFree`: its own cell if still empty, else the nearest empty cell, Fit Contain; with no empty cell it
  stays, and the notice counts it). With only free layers selected: **X · Y · Width · Height · Rotation** (% of the
  sheet) instead of Rotation › menu, Scale, Size, Padding, Cells and Overflow; a mixed selection says when they show.
  Fit, Anchor and Clip to cell skip free layers (*— free layer (no cell to fit)*, *— grid cells only*). Delete removes an
  emptied free layer; ⌘A selects them too; the marquee reaches them.
- **The handle** (step 2, `11-selection-ui.js` `freeHandle`): with only free layers selected, a box over them in ink
  (one layer: its own box, turned with it; several: the box around them all), an HTML layer over the sheet, never in the
  export, on the light tokens of the work sheet in both themes. Drag inside = move (⇧ along one axis); a corner grip =
  size from the opposite corner (⇧ keeps the proportion; ⌥ held during the drag sizes from the centre — ⌥ at the press
  pans the board); just outside a corner = turn (Diego: as Figma; ⇧ in 15° steps). Its lines are 1 px in the blue of
  the sheet's % labels (`--track-accent`; Diego, Dec 1, 2026) and its cursors one family of its own
  (`fvs/cursor-rotate.svg`, `fvs/cursor-resize-*.svg`). The arrow keys nudge by 1 % of the sheet (⇧ 10 %) before the board's own sheet nudge; a
  double press on the box edits the layer in context. The sheet redraws once per frame during a drag; Undo keeps the
  gesture as one settled edit.
- **Photo or SVG layers** (step 3): **Add photo or SVG…** in the Symbol floatbar (off with no grid) puts a file of your
  own on top as a free layer — source `photo`, centred, half the sheet's shorter side on its longer side, in the file's
  own proportion. It goes through the Photo engine (`usePhotoFile` → the `fvs-photo` store, its 2 MB SVG limit and its
  messages; `photoPlan` / `photoImageTag` / `paintPhotoCanvas`): **Normal** keeps the file's colours (an SVG stays vector
  in the export), **Tone** / **Dither** redraw it with the Palette (Dither: vector paths, one per ink, so plates). Panel:
  Replace photo or SVG… (keeps the layer's width), Look, Algorithm and Dot size (Dither; Dot size in 1/100 of the
  sheet's shorter side, so sizing the layer keeps the dots), Contrast (Tone, Dither). A photo stays a free layer: Back
  to the grid skips it and says why; Delete removes it.
- Test: `scripts/test-fvs-symbol-free.mjs` (suite `symbol-free`, 40 checks).

### 6i. The Selection as icons (Dec 1, 2026)

Diego: the Selection section reads as a tool, not a form. Design-system CONSULT + a 14 px legibility pass with Diego.

- **Title** *Selection* (a saved selection: its name), no count — the count is on the canvas box and in *Clear ‹n› cells*.
- **Head**, one row of icons with no frame (hover / picked = `--track-bg`), each named by its `aria-label` and shown on
  hover (`shared/panel.css`, `.org-btn--icon[data-icon-slot]`): Lock cells · Detach · Back to the grid · Save selection… /
  Rename selection… · Save as asset… · Clear ‹n› cells · Delete saved selection. Detach and Back to the grid are hidden
  when the selection holds nothing of their kind, off with the hint when they cannot act (locked, no empty cell, a photo).
- **Cells** (One cell · In proportion · Its grid size) on top, as icons; then **Rotation** (rotate one step counter-
  clockwise / clockwise — 60° on a hexagon or triangle lattice, else 90°; each cell from its own angle — the angle read
  out between them), **Flip** horizontal / vertical (toggles), **Bring forward / Send backward**, on one wrapping line;
  then **Scale** (its icon, the slider, the value), Size / Overflow as before, Padding.
- The rows keep their ids and their selects (`sel-cellprop-span` / `-rot` / `-flip`), hidden and driven by the icons, so
  Compose (the same template) and the tests that set the selects are untouched.
- **Gone from the section**: the Transform / Cells words, the Paper-under hint (the Multiply one stays), **Look** (Style,
  Stroke width, Edit shape… — a double press opens the Element panel on the cell) and **Rule** (hidden; a saved
  selection's rule still applies, `applySelectionsNow`; Suggest still proposes the generators).
- **Icons** (shared/icons.js, Dec 1, 2026): new `rotate-left`, `rotate-right`, `scale`, `bring-forward`, `send-backward`
  (the selection a filled square, in front / behind), `detach` / `attach` (an empty / a filled cell, the arrow out / in),
  `fvs-asset-add`, `fvs-span-one` / `-fit` / `-all`; **replaced suite-wide**: `trash` (no inner lines), `mirror` /
  `mirror-vertical` (the shape and its filled mirror, no axis) — the dashes and close lines closed at 12–14 px.

### 6j. Masking tape — the tape at every level (Dec 5–6, 2026)

From the exploration `explorations/masking-tape/` (live in the explorations menu). Lay strips of tape, paint over, peel:
where the tape was, the paint is gone and the ground shows. In FVS the tape **is the Pattern** (no new concept), with
more line shapes, and it reaches every level. Decisions O-131 … O-138 (ledger §2, 2026-12-05); O-139 / O-140 answered Dec 6 (the template always at the Print size in mm, one file with a group per kind).

- **The lines** (engine `03-tape.js`, through `patternGeometry`): Type **Lines · Crosshatch · Dots · Concentric · Rays ·
  Contour** (Rays from the centre; Contour = the shape inset every Spacing, paper.js, constant width); **Spacing**,
  **Weight** (the tape's width), **Angle**; the tape rows **Amplitude** / **Period** (a wave across the line), **Phase**,
  **Irregularity** + **Seed** (a seeded wobble), **Centre x / y** (Concentric, Rays). Every tape key at its default draws
  the Pattern of before, byte for byte (regression 619/619).
- **Three ways to use them**: *lines to paint* = Style **Pattern** (the lines in the shape's ink); *tape strips* = a
  **Pattern layer** (the lines cut out of every layer below, down to the Paper); *the tape over the shape* = a Pattern
  layer with **Cut out** (the shape is the hole, the lines keep what is below).
- **Per level**: Element (its Pattern block; a layer's **Own pattern**); Component (the pattern is drawn inside each
  cell, so it turns with the rule); **Paper** (Paper › Pattern, the same types; Paper › **Gradient**, its own layer under the Pattern, the ground the holes show);
  **Symbol** — floatbar **Add tape**: a **Tape** free layer over the sheet that cuts through every cell and free layer
  under it (front / back decides), its rows in the Selection's Tape group (FVS-SYMBOL-CONTROL.md §3). Its **Mode**
  (Dec 6, 2026, O-147…O-150): **Cut** (its lines cut down to the Paper, the default) · **Cut out** (its box cuts, the lines
  keep what is under them) · **Ink** (its lines drawn in a Palette ink, picked by index in its **Ink** row, the last ink by
  default, over what is under it — the Tape as a filler; no mask; *Lines to paint* in the template). `tape.mode`; an old
  `tape.patCut` reads Cut out. A Multiply blend for Ink is for later, on request (O-150).
- **The template**: Export › **Tape template** › **SVG to cut** — every piece to cut at the Print size in mm, a legend and
  a 10 cm bar (§8).
- **Recipes**: *Mural* = figure layers + a Pattern layer (wavy Lines) on top + a Gradient Paper; *Cyanotype* = Style
  Pattern (Concentric, centre at the bottom) on a Gradient Paper; *Wave quarters* = a Pattern layer in a Pinwheel
  Component; *Gaps* = Cut out.
- **Not yet**: the peel as Motion (FVS has no clock), a Tape node in the Figure graph, Spray on the gradient.
- **Test**: `scripts/test-fvs-tape.mjs` (42 checks: geometry, Own pattern, Cut out, the Paper gradient, the Symbol Tape
  layer, the template).

## 7. Libraries

The saved Elements, Components and Symbols live in one place: the **Library rail**, the
floating rail on the left (`#fvs-rail` + `#fvs-rail-panel`). The right-sidebar Component and
Symbol libraries were removed when the rail arrived (Oct 3, 2026, `edafc4d`). The rail is shown on
the Element and Symbol steps and in Component Edit (not on the Figure step).

**Library view** (Oct 6, 2026) — everything in one place, larger: the **Library** button in the
floatbar (`library` icon, on every step, Figure included) covers the step's view with a page of
every saved **Element**, **Component** and **Symbol** plus the **Genesis seeds** (the 13 Base Seeds
and your own Genesis seeds, read fresh from `Organica.store.library` on open). The button is
always on — the Genesis seeds are always there, and this is where the Element picks one (Diego). A
Genesis seed lands **whole** on the Element canvas: every shape united, strokes outlined with their
own width, caps and joins (`svgToTileGeo` + `strokeOutlineParts`, the Paper tile's path too), evenodd
holes kept; when Paper.js's union drops part of a shape (Petal turn's four petals touching at one point)
the parts are kept side by side, wound clockwise. Measured Oct 6, 2026: all 13 Base Seeds and 12
synthetic cases (rings, transforms, open / closed / zigzag strokes, round / miter / butt) match their
source at IoU ≥ 0.95 (Sun 0.997 at high resolution). It opens on **All**;
a segmented filter (*All · Elements and Components · Symbols · Assets · Seeds* — *Components* had its own filter until
Dec 3, 2026; since then one filter holds the saved Elements and Components — **Elements and Components** since Dec 4,
2026 (O-120; *Elements* Dec 3), the Elements first, then the Components, each newest first by `savedAt` (one list
mixed by date Dec 3), a Component's tile
carrying its grid after its name, *‹name› · 4 × 2* — `.fvs-libview__meta`, never on the drawing since Dec 4, 2026; a badge on it until then — `LIBVIEW_KINDS` / `libviewItems`) and *Search by name*
narrow it; empty groups are not shown. A tile's click opens it — an Element in the Element step, a
Component on the Element step with that Component in focus (the Component step until Dec 3, 2026), a Symbol in the
Symbol step, a Genesis seed as the Element's Shape.
Under each tile: **Rename**, **Duplicate** (*‹name› copy*, *‹name› copy 2* …), **SVG** / **PNG**
(the thumbnail's own drawing, Paper included; PNG 2000 px on the long side — screen only, no
Print), **Delete** (the rail's rules, below). Genesis seeds are read-only: SVG / PNG only. Thumbnails
stay light in dark mode (a work surface). Esc or the close button returns to the step; changing step
closes it. While it is open the rail is hidden. The rail stays for dragging
onto Symbol cells. Code: `renderLibview`, `libviewTile`, `openLibview` / `closeLibview`,
`libviewDownload`, `deleteSaved`.

**Open by URL** (Nov 25, 2026 — home-hero backlog 1.3): `/fvs/?element=<name>`, `?component=<name>` and `?symbol=<name>`
open that saved piece of the signed-in account's library on its step, exactly as a click on its Library tile does
(`libviewOpenItem`); `?step=element|component|symbol|figure` opens a step (since Dec 3, 2026 `?component=` and
`?step=component` land on the Element step, the Component in focus — §2). It runs once every library pull and both step
boards' pulls have settled (`rt.boardPulls`, `99-boot.js`), so a late account sync cannot draw over what the link opened;
the parameters are then taken off the address (`history.replaceState`), so a reload does not reopen the piece over the
work since. A name not in the library opens the piece's step and says why (the link may be from another account, or the
piece was renamed — links are keyed by name); an empty name just opens the step; a pull that failed says the library could
not be reached. The Library view's **Copy link** (`link` icon, Elements · Components · Symbols) copies `pieceUrl(kind, name)`
(absolute, `encodeURIComponent`) and says *Link copied* on the view's status line. Code: `openFromUrl`, `pieceUrl`,
`URL_KINDS` (`15-export-library-view.js`). Test: `scripts/test-fvs-open-url.sh` (`--only open-url`). Words provisional (O-105).

- **Nothing to show** — on the Element step with nothing saved the toggle is disabled (`aria-disabled`,
  still focusable) and says why: *Library rail — save an Element, a Component or a Symbol first* (`railBlock`,
  Oct 6, 2026). On the Symbol step it always opens (the Symbol's *Save Symbol* footer went on Dec 3, 2026; *Save all*, which
  kept it open on the Component step, moved to the Element step's floatbar the same day).
- **Open / close** — the rail's toggle (**Library rail**, `grid` icon) opens it; the toggle or Esc inside the rail closes it.
  Since Oct 28, 2026 (Diego: *"Rail aperta di default: sì"*, reversing Oct 5's always-closed start) it **opens by default**
  and remembers a close by hand in `localStorage['organica.fvs.rail-open']` (only the toggle and Esc write it; a step that
  hides it, the Library view and an empty Element tab close it without changing the wish). The old
  `organica.fvs.rail` (Oct 3–5) is left in place, unread, as the localStorage rule asks.
- **It never covers the work** (Oct 5, 2026): while the panel is open, the work area reserves its
  width (`#canvas-wrap`'s left padding up to the panel's right edge + `--space-5`, `syncRailSpace`),
  so the Component gallery and the Symbol sheet move right and re-centre instead of sitting under
  it; closing gives the space back.
- **Groups** — **Elements**, then **Components**, each with its heading and newest first (Diego, Dec 4, 2026, late:
  *raggruppa element e component [per] tipologia*; one group *Elements and Components*, headless, Dec 3–4; when no
  Element is saved the live Element is the Elements group's one tile). A Component's grid, *4 × 2*, sits **under** its
  thumbnail (`.fvs-rail__meta`, hidden from assistive tech — the tile's name carries it: *Load Component ‹name› · 4 × 2*),
  never on the drawing (Diego: *il 2x2 non deve stare sulla forma*; a badge over the thumbnail's corner until then),
  Symbols, Assets (and Sets while composing), two thumbnails per row. An empty group is
  hidden. Until Dec 3, 2026 Components was a group of its own, kept visible on the Component step for *Save all* (now a
  floatbar button on the Element step, §5.8). Each tile keeps its kind: drag, the Brush and the Enter verb read it.
- **A click on a tile depends on the step** (the tile's `aria-label` says which):
  - a **Symbol** tile loads that Symbol on the Symbol step (asks first if the Symbol on the
    canvas has unsaved changes);
  - on the **Symbol** step, an Element or Component tile goes into the selected cells — or is
    **dragged** onto a cell (a drop on a selected cell fills the whole selection);
  - on the other steps, a Component tile loads it on the Element step (the Component step until Dec 3, 2026), and an
    Element tile becomes the Paper tile (*Paper Pattern = Element*).
  - **a double-click on an Element or Component tile opens its edit** (Diego, Dec 4, 2026), on any step: it comes in
    as a **new Element on the board** — the Elements already there are left as they are, named as the saved one — and
    an Element opens in its single view, a Component in Component Edit (the new Element carrying it as its one
    candidate). The Library view's *Open* does the same. Until Dec 4 the double-click loaded the saved item over the
    edited Element and stayed on the board. Code: `openSavedElement` / `openSavedComponent`
    (`15-export-library-view.js`) → `hooks.boardOpenFromLibrary` (`18-step-boards.js`).
  - **a saved Symbol goes into cells — in Compose only** (Diego, Oct 8, 2026; the same day: “in symbol the user don't drag a symbol” — in the Symbol step a Symbol tile does not drag, a click loads it): **drag** a Symbol
    tile onto a cell. Its 4 central cells (the centre cell for an odd side) start at that cell — the anchor is
    the dropped-on cell — every other cell keeps its place relative to them, and what falls outside the
    target grid is cut: an 8 × 8 Symbol fits an 8 × 8 grid, a bigger one is cut at the edges. Elements and
    Components keep the grid's structure and their own size. Code: `symbolPastePlan(entry, targets, at)`
    (`engine/11-symbol-ui.js`); in the Symbol step a click on a Symbol tile loads it, as before;
  - **in Compose** (Oct 8, 2026) the rail is the left side (the node bar is hidden while composing,
    `rt.railTarget`): an Element / Component tile dragged onto a cell, or clicked for the selection, becomes a
    content region rule added after the others (so it wins); a Symbol tile dragged onto a cell, or clicked
    (= at the first selected cell), becomes a **paste** region rule (below); a saved **Set** (the rail's **Sets**
    group, shown only while composing — Nov 17, 2026, O-54) dragged onto a cell, or clicked for the selection,
    becomes an **Arrange** region rule of its items (below).
- **Newest first** (Oct 5, 2026) — each group (Elements — with the Components since Dec 3, 2026 —, Symbols) lists the most recently
  saved at the top, so a save is in view at once (at the end it sat below the panel's fold). A
  one-click save (the quick-save circle) shows no notice — its ✓ says it (Diego, Oct 6, 2026: the
  *Saved as …* toast removed); *Save all* still says *Saved 4 Components*.
- **Double-click to edit** (Oct 5, 2026) — double-click an Element tile and the Element step opens
  with it loaded (its shape, layers, look, palette and Paper); double-click a Component tile and the
  Element step opens with it in focus (the Component step until Dec 3, 2026). A mouse single click waits a moment (≈0.2 s) for a possible second
  click, so double-clicking never also places the tile or makes it the Paper tile; Enter on a focused
  tile and a Symbol tile act at once. An Element saved without its settings can be placed, not edited
  (the rail says so).
- **Saving** — Elements and Components save from their own thumbnails (the quick-save circle);
  *Save all* (the Element step's floatbar since Dec 3, 2026 — the rail's Components group until then) saves every
  Component of the edited Element, skipping those already saved. The Symbol saves from the Symbol floatbar's **Save to library** (group *Board*, `#btn-symbol-save`, Dec 3, 2026),
  under its board name, no prompt — see *Several Symbols* (§13). Until Dec 3, 2026 it was the rail's footer **Save Symbol**
  (`#btn-rail-save-lib`, was *Save library* until Oct 6, 2026), which asked for a name.
- **Rename / delete** on each tile (pencil and trash, shown on hover or focus). Rename opens a dialog
  and asks again if the name is taken. Renaming a Component repoints saved Symbols, the Symbol
  pool, Container/Mask references and the Grid pick; renaming an Element repoints every Paper
  tile that names it. **Delete** is one click, no confirm (Diego, Oct 6, 2026: "delete is delete") —
  in the rail and the Library view. **Deleting never changes another creation** (Diego, Oct 6,
  2026): a Component still used (Symbol cells, saved Symbols, Container/Mask) leaves the library but
  is kept, hidden, under a new key (`‹name› (deleted ‹id›)`, every user repointed to it), so those
  creations draw exactly as before; an Element that is the open Paper tile is kept hidden the same
  way. Hidden entries nothing uses any more are swept on the next delete (`sweepHiddenSaved`).
  Elements placed in Symbol cells are copies already, so deleting one changes nothing. (Until Oct 6,
  2026 removing a used Component asked first and left its cells empty / a missing marker.)
- **Rectangular Components take their block** (Oct 4, 2026). On a regular rectangular Symbol
  grid (every column × row once — Rectangular and its kin; not polygons, not merged bento cells)
  a Component occupies the Symbol cells its proportion asks for: columns × rows reduced by their
  common factor — 1×4 → 1×4 cells, 2×4 → 1×2, 2×3 → 2×3; a square Component (1×1 … 4×4) stays in
  one cell. A turn of 90° / 270° swaps the block. Arrange places blocks top-left first and skips
  the cells a block covers (they become empty holes under it); placing a Component from the rail
  or Choose content does the same where it fits. Where a block does not fit — the grid's edge, a
  cell already covered, a locked cell — the Component sits in its own cell, reduced, as before.
  Stored as `span: true` on the anchor cell; the block is resolved at draw time
  (`symbolSpanLayout`), so preview, SVG, PNG, selection and hits agree. Fit acts on the whole block;
  **Fixed size** is a size *per cell*, so a block multiplies it by its length in cells along its
  long side (`fixedK`, `placeInBox`) — a 1×2 Component in Fixed keeps the same scale per module as
  a square one in a single cell (until Oct 5, 2026 it shrank to half its block).
  **Each module in its own cell** (Oct 5, 2026): when the block's cells differ in size (a border
  dragged by hand, a Wave grid), the Component's modules follow them — module 1 in cell 1, module 2
  in cell 2 — instead of being spread evenly over the block (`modulesToBlockCells`: the frame is cut
  in one band per block cell, each band takes its cell's share and its modules move / stretch with
  it; follows the cell's turn and flips). Equal cells draw exactly as before. SVG and PNG agree
  (0 differing pixels measured). Suggest and polygon / Loom
  grids stay one cell per Component for now. Symbols saved before this are unchanged.
  **Cells — One cell · In proportion · Its grid size** (Diego, Oct 27, 2026 — *"posso scegliere se quel component deve
  occupare una sola cella o tutte le celle che lo compongono … l'inizio è sempre top left"*): a row of the cell panel,
  for a Component cell on a regular grid (hidden otherwise). *In proportion* is the block above (`span: true`, every
  placement's default — unchanged); *Its grid size* covers every cell the Component is made of (`span: 'grid'`, 2×4 →
  2×4, turned 90° / 270° swapped), from its cell as the top-left; *One cell* = `span: false`. Where the full block does
  not fit — the grid's edge, a cell already covered, a locked cell — it is **cut**: it covers the cells that are there
  (along the first row to the obstacle, then down while that whole row is free — `spanBlockCropped`), the Component keeps
  its full size (placed in the whole virtual block, extended by the grid's own step) and is drawn only inside those cells
  (a clip even with *Clip to cell* off; `region.cut`); the panel says so. A new drop on the cell goes back to *In
  proportion*. Arrange keeps *In proportion*; Suggest keeps each content's own Cells (§6a). Test: `scripts/test-fvs-symbol-cells.sh`.
- **A Symbol from Elements only** (Oct 4, 2026). With no saved Component, Fill the grid builds the
  grid anyway and fills it from the **saved Elements** (the latest 8, weight ×1, `elementPool()`),
  each placed as from the library rail. Arrange rules work as with Components; Suggest reads
  Components only, so with Elements alone the cells are arranged (the hint says so). As soon as a
  Component is saved, the pool is the Components again.
- **Saved Elements in a Symbol keep their colours** (Oct 4, 2026). A saved Element placed
  from the library rail carries the palette it was saved with (`cell.ownColors`). With
  **Colour by → Palette in order** (`own`, *Element's own colours* until Oct 15, 2026) — the cell draws
  in it: its first ink for the shape, every layer's ink for a stack (through `withEntryInks`,
  like a Component's own palette). Pick any other rule (By cell order, Checkerboard…) and every
  cell, saved Elements included, follows that rule on the current palette. Under the default the cell also
  draws the Element's own **Paper** (colour + texture, `cell.ownPaper` / `cell.ownAppearance`) under it,
  in the Element's frame — as its library thumbnail shows it, like a Component's paper. Cells without a
  saved Element, and every Component-step cell, are coloured by cell order under the default.
  Cell properties → Colour still overrides a single cell. A saved Component always keeps its
  own palette.
- Entries named `Tile · …` are working copies made by *Tile in Grid* and the
  recipes; they are marked `auto`, hidden from every list, and pruned at start.

---

## 8. Export

Export popover: **PNG**, **SVG**, **Figma** (posts the active step's SVG to the
Organica Figma plugin, like Spore/Pollen/Halide).

- **Screen / Print** — Print exports at a real physical size, DPI and bleed with
  crop marks and a DPI chunk in the PNG. Non-square artwork (a rectangular Loom
  grid) keeps its proportions: the width drives the scale, the height follows.
- **Variants** — rows of Fill/Stroke, ink, paper, stroke width → one file each,
  SVG or PNG at ×1/×2/×4.
- **Plates** — one black-on-transparent file per ink, with registration marks in
  Print mode (needs a bleed of at least 8 mm).
- **Tape template** (masking tape Phase 4, Dec 6, 2026) — shown when the active step has tape (a Pattern layer, Style =
  Pattern, a Paper pattern, the Symbol's Tape layer); **SVG to cut** saves the pieces to cut at the Print size in mm
  (whatever the mode; crop / registration marks as Plates), always SVG: hairline outlines in laying order, one group per
  kind (*Tape strips: lay them, paint over, peel* · *Tape: cover the shape; the lines are cut out* · *Lines to paint*),
  the shapes dashed, a legend (pieces, tape width and spacing in mm, size in cm) and a 10 cm bar. How: the step's SVG is
  drawn once with its tape lines tagged (`live.tagTape` → `data-tape` role + `data-tape-s` spacing, from
  `patternAttrs`; never in a normal drawing), `tapeTemplatePieces` (engine/15) reads it back — every line's stroke as an
  area (paper.js), mapped to the sheet through every transform and through the element that uses its mask, clipped by
  every clip on its way up and the canvas; a strip that cuts is also kept to the shapes it cuts; Cut out = the shape
  minus the lines, one piece. A Component's turned cells turn their pieces. Test: `scripts/test-fvs-tape.mjs`.
- **Social** (Nov 25, 2026, `docs/SOCIAL-EXPORT.md` §6d) — the active step's SVG fitted whole in the four social
  sizes (4:5 · 9:16 · 1:1 · 16:9), a PNG + an SVG each, one ZIP; always screen pixels, Print settings don't apply.
- **Recipe** — save/load everything needed to rebuild the work as one JSON file.
- **Starting points** live in the Figure tab (New figure… → the "Classic · …" seven:
  circle, leaf block/wave/outline/two-ink, pinwheel, kaleidoscope), where the whole
  chain incl. the Grid repeat is visible. The Element panel's "Start from a recipe"
  was removed Oct 4, 2026 — it landed on Component and its repeats showed nowhere.

---

## 9. Motion

Per-cell colour / scale tracks or a whole-field pan on the Component and Symbol
steps, previewed live with the floatbar's Play.

---

## 10. Regression suite

`fvs/_test-regression.html` (dev only): loads `/fvs/` in a hidden frame, runs a
fixed battery of builds, hashes every SVG and diffs against
`fvs/_regression-baseline.json`. Open it on the dev server and press **Run** —
expected: *All N cases match the baseline*. When a change is intentional, use
**Show JSON to record** and update the baseline in the same commit. New Flexible Visual System
behaviour gets new cases in `battery()`. It is run before every commit that
touches `fvs/` or the shared files Flexible Visual System uses. Since the split (§11) the battery runs inside
`with (window.__fvs)` — the test surface puts every export there — and awaits `loadFigureTier()` first.
`scripts/test-fvs-qa.sh` adds boot health, every view in both themes, export parity and the lazy Figure check
(baseline `fvs/_qa-baseline.json`); `scripts/test-fvs-ui.sh` drives real mouse journeys; `scripts/test-fvs-perf.sh`
times Component saves (click → painted frame) across every cell shape × grid shape × size and traces the paint / GPU
work of each cell shape (header of the script for the options).

Not covered: PNG byte content, cross-browser behaviour (see the backlog in
CLAUDE.md).

## 11. Architecture (Oct 2026 — the split)

Until October 2026 the whole tool was one 903 KB `fvs/index.html` with a 736 KB inline script. It is now:

| Part | What | Loaded |
|---|---|---|
| `fvs/index.html` | head, markup, one `<script type="module" src="/fvs/js/main.js">` (~120 KB) | always |
| `fvs/fvs.css` | the tool's own sheet (was the inline `<style>`; linted by css-lint, audited by ds-audit) | always |
| `fvs/js/engine/NN-*.js` | **engine** — model + logic, no DOM UI (~303 KB): the Seed geometry (`SEED_TYPES`, Split, Cut out, Irregularity), `getSeed` / `getGrid` / `getElementAppearance`, rule builders, every renderer (`buildComponentSVG`, `drawComponentCanvas`, `buildSymbolSVG`, `drawSymbolCanvas`, `tierSVG`), Suggest, colourways, Loom models, Figure checks and mutations; the model (`state`, `live`, the saved-item stores) and the panel reader | first |
| `fvs/js/NN-*.js` | **UI** by component view: 00 core · 01 geometry · 02 Element panel · 03 rules · 04 appearance · 05 Component render · 06 Component UI · 07 library · 08 Symbol grid · 09 Symbol render · 10 Arrange/Suggest · 11 Symbol UI · 12 shell · 15 export, rail, Library view · 99 boot | in that order |
| `fvs/js/13-figure-engine.js`, `14-figure-ui.js` (+ their `engine/` halves) | the Figure tier (~96 KB) | **on demand** — `lazy.js` `loadFigureTier()` → `figure.js`, the first time `setTier('figure')` runs |

**Order.** Each file imports by name what it uses from *earlier* files only, so modules evaluate in the
order the single script used to run (`main.js` lists them). A reference from an earlier file to a later
one — only ever made at run time, never while loading — goes through **`hooks.*`** (`fvs/js/hooks.js`):
the later file `provide()`s live getters as its first statement. Finding one in the code means "this
reaches a later file". A top-level variable that more than one file assigns lives on **`rt`** (UI-side,
7 left; values the engine needs are on `live` instead)
(`fvs/js/rt.js`: `rt.paperPatternOn`, `rt.appearanceOverride`, …) — an imported binding is read-only.

**Adding code.** Put a function in the file of its view; import what it needs from earlier files. If it
must call something in a later file, call it as `hooks.name()` and add `name` to that file's
`provide({…})`. A new top-level variable written from another file goes on `rt`. Engine files
(`fvs/js/engine/`) must stay engine: `scripts/check.py` ("fvs engine") fails if one imports a UI file
or touches a panel control, page element or UI `Organica` call. Figure code stays in its two files so
it keeps loading on demand; anything outside Figure reaches it only through `hooks` after
`loadFigureTier()`.

**Test surface.** `fvs/js/test-surface.js` puts every export on `window.__fvs` (live getters; `rt`
fields get + set), plus `__fvs.ready` / `isReady`, `loadFigureTier`, and the one test hook in the tool:
`rt.afterLoadSymbolGrid` (called by `loadSymbolGrid`, null in use — the regression battery pins *Clip to
cell* with it). Figure names throw "await __fvs.loadFigureTier()" until Figure has loaded.

**Scripting an Element through `__fvs` — two rules** (Nov 25, 2026, from the home-hero captures; both were thought to be
bugs, both are the panel being the source). (1) **The panel owns the active layer.** `getSeed()` / `seedForSnapshot()`
call `syncActiveLayer()`, which writes the Shape panel and the look controls (Style · Stroke W · Rounded · Width ·
Length) over `state.layers.items[active]`. A layer written in code keeps its seed and `look` only if it is not the
active one; to load a stack built in code, hand it to `applyElementSnapshot(seed, appearance)` (or
`applySeedToPanel(seed)`), which puts the active layer into the panel (`showLayerStyle`). By hand nothing is lost: a
Width set on the panel is kept on save, in a stack render and on reopening the saved Element (checked headless). (2)
**The Rectangle box rides on the grid.** A Component's cells take the Element's proportions from `grid.aspect`, which
the tool's own grids carry (`03-rules.js`, `if (state.cellAspect !== 1) g.aspect = …`). A grid written by hand for
`buildComponentItems` / `buildComponentSVG` must carry `aspect: state.cellAspect` too, or a Rectangle Element draws in
a square cell.

**The panel reader (Oct 2026).** The engine never reads the page. A control's value comes through
`pv(id)` (its value, like `ctrl(id).value`), `pc(id)` (a checkbox, like `ctrl(id).checked`), `pr(id)` (either)
and `val(id)` (`parseFloat(pv(id))`), all in `engine/00-core.js`. They ask **`panelSource`**, which the UI
points at the controls once (`setPanelSource`, in `00-core.js`): the same values, read the same way, so
nothing drifts — there is no copy to keep in step. A port plugs its own state into `setPanelSource`
instead. **Reading** a control anywhere: use `pv` / `pc` / `val`. **Writing** one stays UI
(`ctrl(id).value = …`).

**`live`** (`engine/00-core.js`) holds what render code and the UI share at run time — the render
overrides (`appearanceOverride`, `variantAppearance`, `inkPaletteOverride`, `layerInkOverride`),
`paperPatternOn`, the Symbol caches, the stack draw counter, `contentOverlayFit`, `lastFigureMeta`. It is part
of the model, like `state`; a new value of that kind goes there, not in a top-level `let`. The engine's one
page call is `offscreenCanvas(w, h)` (an unmounted canvas for compositing and raster checks).

**What stays UI.** Everything that builds, wires or reads the page beyond a control's value: panel
syncing, galleries, the rail and Library view, overlays, drag, the Figure runner (`runFigureRecipe` drives
the panel), exports that download.

**How it was made.** Mechanically, on branch `fvs-split`: `scripts/fvs-split.mjs` (anchor-based cut into
classic files, every line placed once, no parse-time reach into a later file) → `scripts/fvs-modules.mjs`
+ `scripts/fvs-engine.mjs` (exports/imports, hooks, rt, engine extraction, lazy Figure). Each stage
passed the regression (unchanged baseline) and `test-fvs-qa`. The generators were deleted at the merge
(Oct 6, 2026; in git history) — **the files in `fvs/` are the source: all FVS development continues here.**

**The old single file** is archived, frozen, at `archive/fvs-single-file/index.html` (main `2fcbd69`, the last
version before the split): never edited, never linked, `noindex`. It still runs at `/archive/fvs-single-file/`
and shares the live library (same storage keys) — useful to compare against or to recover old code, nothing
more. A fix goes in `fvs/js/`, never there.


## 12. Figure graph (shipped Oct 7, 2026)

Figure is a node **Graph**: Canvas, Grid and Palette nodes (the foundation), content from the saved libraries only (**Element / Component / Symbol / Set** nodes), rule nodes, and several **Figure** nodes side by side, each showing its own variations. The plan and Diego's decisions live in `docs/DESIGN-DECISIONS.md`; this section follows the phases (all shipped; the audit of Oct 7, 2026 is §12.7).

### 12.0 Words and port colours (decided Oct 7, 2026)

- **Words** — every visible string of the graph is in `docs/UI-COPY.md` §2 (the *Figure graph* rows): Graph, Nodes (the left bar; *node bar* in docs, never "node palette"), the four categories Foundation · Content · Rules · Output, the node and port names, Section (not Frame), Variations / Vary by / Keep / Pin / New variations, Compose → Composition, Region rule, the states and notices. Use them in code and docs from the first commit.
- **Port types and colours** — `canvas · grid · palette · content · rule · composition · figure`, one `--port-<type>` token each (light + dark, ≥ 3:1 on `--paper` and `--panel`, from TuneSutra’s Riso standard inks — table in the ledger, O-34). A port always shows its label and shape as well; colour is never the only cue. Rhizome maps SVG → content, Image → figure, Grid → grid, Color → palette, Number → rule, Points → composition.

### 12.1 The pure evaluator (Phase 1)

`evalFigure(recipe)` (`fvs/js/engine/16-figure-eval.js`, Figure chunk) renders a recipe v2 to `{ svg, tier, levels: {component, symbol}, metas, stats, shapes }` **without touching the page or the user's work**. It is what every Figure node calls, once per variation.

- **Same output as before.** It takes the steps `runFigureRecipe()` takes through the panel as model-only operations. `scripts/test-figure-eval.sh` renders all 25 catalog figures and checks them against `fvs/_figure-eval-baseline.json` (recorded from `runFigureRecipe()` on a fresh page per figure, `--record`): byte-identical.
- **Pure.** It runs inside `withFigureSandbox(fn)`, which
  - starts from FVS as it was at boot (`figurePristine` in `engine/00-core.js`: `state` and `live` cloned, plus a **virtual panel** of every control, captured by `captureFigurePristine()` in `fvs/js/00-core.js` just before `markReady`), so the result depends on the recipe alone;
  - points the panel reader (`pv` / `pc` / `pr`) at the virtual panel. A value set on it is sanitised the way the real control would hold it (a detached copy of the control is asked), so a range clamps and snaps, a select drops an unknown option;
  - keeps Library writes (the Grid's auto `Tile ·` entry, a sealed Symbol's Components) in memory;
  - puts every original object back afterwards.
  The test checks that `state`, `live` and every panel control are unchanged after a run, and that a figure gives the same SVG after another figure and on a changed panel.
- **Fast.** No DOM events, no re-render: about 0.4 ms per catalog figure warm (slowest 1 ms).
- `runFigureRecipe()` (`fvs/js/13-figure-engine.js`) drives the panels; no screen uses it any more. It is **test-only** since Oct 7, 2026: the Figure bundle no longer loads it — the regression page and the QA / eval scripts call `__fvs.loadFigureTestRunners()`.

### 12.2 The Figure graph on screen (Phase 3a)

- **Layout.** Left dock = the node bar (`#fg-nodebar-dock`, an `.org-dock`): Foundation · Content · Rules · Output; Content lists the saved Elements and Components as thumbnails; drag onto the graph or click to add. Right panel = the selected node's settings (`#fg-inspector`); while the graph is on screen the panel shows **only** it — the global Palette and Rules sections are hidden (`#panel:has(.tier-block.is-graph.active)`), since every colour now lives in a Palette node. Bottom floatbar group `#fb-figure-actions`, in this order: New Figure… · Undo · Redo · Delete · Fit all · Fit selection, then the FVS-wide Library and Export.
- **Nodes.** Canvas (the Symbol step's own Canvas controls), Grid (Loom's generators, inside the Canvas), Palette (inks + Paper + Colour by), Element / Component (a saved entry + a copy of it), Figure (Cell fit — *Fit in cell* until Dec 3, 2026 — Clip to cell). Default names Canvas 1, Grid 1 … are given when a node is made; the card shows the type above the name.
- **A Figure always has a Canvas and a Grid.** Adding a Figure attaches the selected / last Canvas and Grid, or makes them. The one feeding a Figure can't be deleted (Delete is `aria-disabled`, the reason is its description and a notice).
- **Saved.** The graph being edited autosaves to `Organica.store('fvs-figure')` → `Current graph`; the view (zoom, pan) to `localStorage['organica.fvs.figure-view']`.
- **Colour.** A Palette recolours the content it feeds: Elements by its *Colour by* rule, Components through their colourway (the Palette's inks + Paper; the Component's own colour rule still picks which ink goes where). **Keep own colours** on the Figure leaves every content in the colours it was saved with.

### 12.2b Figure ← Symbol (Oct 29, 2026)

Diego: *"Figure è attivo solo quando almeno un symbol è creato. Il default rimane così ma deve caricare il symbol. Quello
che è in Symbol e quello che è in Figure devono essere sincronizzati, quindi se ho 3 symbol vedo 3 figure con i symbol
creati"*; *"Symbol si sostituisce a quello che oggi è la canvas figure, le logiche rimangono invariate"*.

- **The Symbol node** (`engine/17-figure-nodes.js`, type `symbol`, Content, hidden from the node bar, icon `fvs-symbol`):
  params `{symbolId, name, snapshot: {work, components}}` — the Symbol's `work` as the Symbol board keeps it (grid model,
  cells, Palette, clip, Overlap) + a copy of every Component its cells hold. Card: the Symbol's picture, *Edit it on the
  Symbol step*. It can't be deleted in the graph (`protect`); nor can its Figure.
- **A Figure of a Symbol** (`params.symbolId`): its inputs are **Symbol · Palette · Rules · Composition** (`meta.inputs` is a
  function of the node) — the Symbol takes the place of Canvas + Grid + Content. `compileFromSymbol` makes the sealed
  Symbol level from the Symbol's own cells (Palette optional, else the Symbol's; Keep own colours as usual; a Component rule
  poses the cells by their place, as on any non-square grid); Rules, Composition, Repeat, Rotate & mirror and Variations
  work as on any Figure (a variation never changes a Symbol's grid or content). Its panel has no Canvas · Grid · Fit · Clip.
- **The sync** (`syncSymbolFigures`, `17-figure-graph.js`), one way, on every visit to the step and when the graph mounts:
  every Symbol of the board with a filled cell gets a Symbol node → Figure, named as the Symbol; an edit or a rename follows;
  a Symbol deleted on the board takes its pair with it; an empty Symbol gets none (one emptied since keeps its Figure, which
  says *Fill a cell of this Symbol in Roots symbols*). What the Figure adds stays. The board side: `hooks.boardSymbols`
  (`18-step-boards.js`) — the edited Symbol taken again first (outside the Figure step). Copying a Symbol node or its
  Figure makes a copy the sync does not follow. **Every Symbol's Figure on screen** (`showSymbolFigures`): entering the step,
  a Symbol's Figure less than a quarter inside the view (the saved view can leave one added later below the floatbar)
  makes the view fit all (Diego, Oct 29: *"se ci sono due symbol in symbol dobbiamo ritrovarle anche in Figure"*).
- **A Variations from the start** (Oct 30, 2026 — Diego: *"metti di default una variations generata sempre in automatico per
  facilitare la comprensione del tool"*; on Canvas and Grid connectors for a Symbol's Figure: *"lascia così perché quello si
  cambia solo nelle variations"*): a new Symbol → Figure pair also gets a Variations node wired to the Figure, its three
  variations drawn beside it; rows are 1680 board units apart so each Symbol's variations keep their own column. Its Vary is
  **Palette › Order · Another palette** (`vary: {palette: ['order', 'lib']}`) — a variation never changes a Symbol's grid or
  cells, and on a one-ink black Symbol (the default) Hue and Lightness draw nothing visible. With no Palette node wired,
  `varyInputs` varies the **Symbol's own palette** (before, every draw was *No visible change*). It is an ordinary
  Variations node (edit, delete); a Symbol deleted on the board takes it too. Pairs made before keep what they had.
- **The starter graph**: the Symbols' Figures; with none filled, the classic Canvas · Grid · Palette → Figure 1
  (`classicStarter`, also what the Figure board test draws on). Graphs saved before keep their Figures; the Symbols' are added.
- **The Figure step button** (`syncFigureTab`, `12-shell.js`): `aria-disabled` + *Figure — fill a cell on the Symbol step
  first* until a Symbol has a filled cell; a click then stays and says so. `setTier('figure')` itself is not gated (code, tests).
- Found on the way: after a Figure visit (left through Symbol) the Symbol board stopped keeping the edited Symbol and its
  ⌘Z until Element / Component was visited (`snap` / `editable` read `preFigureSnapshot`) — now they read the active step.
- The recipe's base Element is a plain Shape, never a Stack or a drawn one (each seed cell draws from its own
  seedParams; a Stack set as the panel's type alone threw — Diego's Symbol with Stack cells, Oct 29, 2026).
- **A variation's own Canvas and Grid** (Oct 30, 2026 — Diego: *"I tried canvas on the variation 1 and it doesn't change the
  symbol … grid no"*; before, `compileFromSymbol` ignored both). A Variation's Canvas is its page (Screen / Print, bleed —
  what the Export reads) and the Symbol's grid is built again in it with its own generator and settings (borders dragged on
  a Rectangular grid stay); a Grid builds the new grid in the Symbol's canvas (or that Canvas). The cells follow as a
  repeating motif, as on the Symbol step (`carrySymbolCells`); a lattice, or a Symbol grid with no canvas of its own, is
  fitted on the page. The variation's own change is still made on top. The Figure itself keeps no Canvas / Grid input,
  and its Variations panel lists no Grid or Content row (a variation never changes them by itself).
- **The Symbol's saved selections in its Figure** (Oct 30, 2026 — Diego: *"Ponte 1 e 2"*, after the analysis that the
  selection rules should not be copied as Figure nodes). They travel in the Symbol node's snapshot (`work.zones`) and are
  applied again, before the Figure's own rules, by the same evaluator (`applyZones`, level field `zones`, 16-figure-eval):
  (1) on a variation's **new Grid** — the cells as a motif first, then every saved selection takes its cells again (a whole
  column stays a column, a Symmetry is drawn again on the new grid), as the Symbol step does after a rebuild; (2) when a
  variation **changed one of them** — Vary **Selections** › **Rule** (another rule of the same family: a wallpaper group,
  a rosette, a Field signal or photo drive, Continuity's contents, a Rhythm sequence or walk, an arrangement, a Symbol
  rule) · **Random draw** (a new seed); *New seeds only* redraws them too. Caption *Selection: Edge · Symmetry p31m*.
  Otherwise the cells already hold them and nothing is applied again (the Figure as before). Only on a Symbol's Figure
  whose Symbol has such a selection; classic Figures never list it and draw as before. Words: O-81.
- **A Symbol's Figure or variation, double-clicked → the Symbol step** (Oct 30, 2026 — Diego: *"al doppio click sulla
  figure, in symbol variant dovrebbe andare su symbol edit … Symbol 1.a, che se si modifica diventa un symbolo nuovo"*;
  answers: born at the first edit · Symbol + rules in Figure · independent with a link · the mother opens on Symbol).
  | Action | Result | New Symbol? |
  |---|---|---|
  | Double-click Symbol 1's Figure | Symbol step, Symbol 1 edited (Compose: the panel's Compose button) | No |
  | Double-click a variation | a **draft *Symbol 1.a*** beside Symbol 1 (sheet: *Draft from Symbol 1 · variation 2*) — the variation's grid (its own Canvas / Grid too), its cells after the selections, its palette (own), its selections | Not yet |
  | …left untouched (another step, another Symbol) | the draft goes; Figure unchanged | No |
  | …its first edit | **Symbol 1.a** is kept; notice *Symbol 1.a is a Symbol now — it gets its own Figure*; in Figure: Symbol node (*From Symbol 1 · variation 2*) → Figure with **copies** of the mother's Rules chain + Composition (+ the variation's own rules) → Variations; it draws as the variation did | **Yes** |
  | ⌘Z after it | the edit goes back, Symbol 1.a stays | (stays) |
  | Double-click that variation again | opens Symbol 1.a (the variation is pinned, caption *· Opens Symbol 1.a*) | No |
  | A variation of Symbol 1.a | draft *Symbol 1.a.a* (one letter per level; 1.b, 1.c … for siblings) | At its first edit |
  | A classic Figure / its variation; Use variation · New Figure from this · Pin | as before (Compose; in Figure) | No |
  Versions: 1.a is a fork — no change reaches it from Symbol 1 or back. The link (`from` on the board record: mother id,
  variation, key = Variations node | slot | seed, a fingerprint of the mother, the rules copied) reads *From an earlier
  Symbol 1 · variation 2* once Symbol 1 changes, *From Symbol 1 (deleted) · …* once it is gone. A draft is never saved.
  Code: `engine/16-figure-eval.js` (`symbolCells`, the cells before the Figure's rules), `engine/17-figure-nodes.js`
  (`symbolWork` on a Symbol Figure's result), `18-step-boards.js` (`openSymbolDraft`, birth in `noteEdit`, `dropSymbolDraft`
  on leaving), `17-figure-graph.js` (`openOnSymbolStep`, the sync's copied rules). Test `test-fvs-symbol-from-variation` (15).
- Rule nodes (Cell rules · Component rule · Rotate & mirror · Repeat in grid · Composition) on a Symbol's Figure change it
  and every variation of it; on one variation, that one only — checked, they already worked.
- Tests: `scripts/test-fvs-figure-symbols.sh` (16) and `scripts/test-fvs-figure-symbol-vars.sh` (35: Canvas / Grid on a
  variation, the saved selections on a new Grid and varied, every rule node on the Figure and on a variation, an Element with a duplicated layer and a Segment with a Wave
  through Element → Figure → Variations); the Figure board and QA suites fill a Symbol first.

### 12.3 The old Figure UI, retired (end of Phase 3, Oct 2026)

Diego's go-ahead, Oct 7, 2026. The graph is the only Figure UI now.

- **Removed:** `fvs/js/14-figure-ui.js` (the pipeline strip, the starting gallery, the step panel, the Advanced form with its JSON box, the paint toolbar, the on-canvas handles, the Variations overlay, the reference-image overlay, the Checks report), its markup in `fvs/index.html` (the old Figure view, the Figure panel block, the global *Rules* chip section) and its CSS; from `engine/14-figure-ui.js` the two functions that read the Advanced form (`figureRecipeFromForm`, `isFormRule`).
- **Kept, because the graph and the next phases use them:** the recipe runner `runFigureRecipe` (`13-figure-engine.js`, what the evaluator's baseline is recorded from), every pure piece of `engine/14` — the catalog, `describeRule` (the Cell rules chips), `paintCell` / `FIGURE_TOOLS` (Compose, Phase 5), `applyHandle`, the mutations / `figureNeighbours` / `figureShuffle` (Variations, Phase 4), `figureChecks`, `normMask` / `maskIoU` — and `rasterMask`, moved from the UI into the engine (offscreen canvas).
- **Regression battery:** 50 cases retired with the UI they drove — the strip (`figstrip:*`), the form round-trips (`fig:form:*`, `fig:hex:roundtrip:*`, `fig:rec:roundtrip:*`, `bridge:form`), the old tab wiring (`fig:tier`, `fig:json:error`), the step panel (`paint:step*`, `paint:formkeeps`, `paint:isformrule`, `fig:seedmain:*`), the on-canvas handles (`handle:*` except `handle:toggle`), the toolbar / shortcuts / overlay (`play:shuffle:ui`, `play:locks:ui`, `play:shortcuts`) and the six-action journeys (`ux:*`, `ux12:*`, `fig:switch`). 0 changed; 346 cases remain. The engine behaviour those cases also exercised is covered by `scripts/test-figure-eval.sh` (25 recipes byte-identical, purity) and `scripts/test-figure-graph.sh` (the 25 built-ins as graphs, byte-identical).
- **QA:** the Figure gallery view check is now *New Figure…* (the Built-in Figures); export parity runs the recipes through `runFigureRecipe` — the same 15 hashes.

### 12.4 Many outputs (Phase 4)

- **Variations** — *since Oct 9, 2026 a node of its own, §12.10; the controls below moved there unchanged.* Until then on every Figure node (UI-COPY §2): *Variations* (count 1–12, default 4) · *Vary by* (Random seed · One change · Several changes) · *Random seed* · *Keep* (Content · Palette · Cell rules · Grid · Rotate & mirror) · ~~*Layout* (One row · Rows)~~ — removed Oct 8, 2026: the variations are child Figures, §12.8. A variation changes the Figure's own inputs (`varyInputs`, `engine/17`): the Grid's size or seed, the Palette's hue (contrast-solved) or ink order, how several contents spread over the cells, a cell rule, a turn / mirror once there is a repeat. Variation 1 is the Figure as set up. On a child Figure, an input wired by hand counts as kept — the change goes elsewhere (§12.8, *Inheritance*). Deterministic per seed; a variation identical to another is replaced. **Pin** keeps a variation through **New variations**; **New Figure from this** = a sibling Figure with the same wires and that variation fixed (`params.fixed`, chainable).
- **Sets** — a Set node (Content) is an ordered list of saved Elements / Components, saved as **saved Sets** (`Organica.store('fvs-sets')`, listed in the node bar). Wired into a Figure with **Variations per item** on (default), each item gets its own group of variations, labelled by the item; off, the items are mixed over the cells. A list travels on a thicker wire. At most `FIGURE_RENDER_CAP` (24) figures per Figure node — fewer variations per item, then fewer items, and the card says so (ledger O-37: 48 froze the board for ~0.7 s at the Phase 4 checkpoint). **New Figure from this** on an item's variation makes a Figure of that item only (`params.onlyItem`, by name then place; *Use the whole Set* undoes it); the fixed variation carries the **Keep** it was drawn with, so the copy draws the same figure.
- **The board** — **Sections** (⌘G / *Add section* around the selection; drag the label to move what is inside; rename in place; resize; Delete removes only the section); a built-in Figure opens inside its own section. Below 50% zoom cards become chips (names at a constant size, previews kept). With nothing selected the panel lists the Figures (with their foundation) and the Sections — a click fits the view. A committed change to a shared Canvas / Grid / Palette pulses every Figure it feeds.

### 12.5 Compose (Phase 5)

- **The mode** (ledger O-32): double-click a Figure — or one of its variations (child Figures, §12.8, since Oct 8, 2026) — or its panel's **Compose** → the Figure's own cells (its first level, before any repeat) on a light sheet with a selectable outline overlay; breadcrumb *Graph › Compose ‹Figure›*, *Done* / Esc back to the graph at the same view; the note under the breadcrumb reads *Applies to all ‹n› variations of ‹Figure›* on a Figure, *Variation ‹n› of ‹Figure›* on a child. The floatbar is Done · Undo · Redo (+ Cell fit and View since Oct 8, §12.5a); the left dock holds the saved items to drop (*Content*). ~~The selection tools Row · Column · Similar cells · Range~~ were removed Oct 8, 2026 — Compose selects as Symbol does (ledger §2).
- **The Composition node** — created and wired with the first rule (one undo step with it), named *Composition n* — is an ordered list of rules `{ when, do }` applied after the Cell rules (`applyRulesToContent`, `engine/16`): `when` is the Cell-rule selector plus `at: [[row, col], …]` — clicked, ⌘-clicked and dropped-on cells are stored by **grid address**, so they name the same cells when the Grid changes (a grid whose cells share an address falls back to `index`); Range stores a `row` × `col` box; the (retired, Oct 8) tools stored `row` / `col` / `class` / `ring` / `parity` — still read, so older Compositions draw unchanged; `do` adds, to the Cell-rule actions, `content` (a saved Element / Component dropped in), `toggle`, `color` (a Palette ink), `symbolRule` (a Symbol-step rule over the region: oscillator, checkerboard, rows, columns, radial, wave, orientation, random — with that rule's settings from the Symbol step and its own seed), `arrange` (the region gets the Figure's own content by an Arrange class) and `pattern` (Lines / Crosshatch / Dots / Concentric — a per-cell appearance patch, `cell.appearancePatch`, honoured by the Symbol renderer for Element and Component cells; absent = byte-identical output).
- **Colours** — a Component a rule puts in a cell (drop, Arrange) takes the Palette's colourway like the Figure's own Components (`first.paletteColourway`), unless *Keep own colours*. A live Arrange (`arrange.live`, the default from the panel) lays out the content feeding the Figure *now*, not a copy taken when the rule was made.
- **Shared** — a Composition feeding other Figures says so (*Shared with Figure 2 — edits change both Figures.*) with *Make a copy for this Figure* (the copy is rewired to this Figure only).
- **Chips** — hover / focus outlines the rule's cells on the sheet; a click selects them; seeded rules (Symbol rule, Arrange) have *New random seed*.
- **Survival** — a Figure's Composition reaches every variation that has none of its own (a child with its own Composition draws that one instead, §12.8); a rule naming cells the grid no longer has is kept and reported per rule (`composeLost` → `{rule, cells, none}`): *Region rule 3 (row 2, column 9 → Empty): row 2, column 9 is not in this grid any more — kept, not drawn.* — or *it matches no cell in this grid* for a row / column past the edge — each with *Delete region rule n*. The notes follow every new result of the Figure.
- ~~Quick tools (Toggle · Empty · Filled · Rotate · Flip) are text buttons in the panel~~ — removed Oct 8, 2026 with *They get*; see below.

#### 12.5a Compose = the Symbol step's cell editor (Oct 8, 2026)

Diego, Oct 8, 2026: Compose has "exactly the same" design and features as the Symbol step (ledger §2, *Compose = the Symbol step's cell editor, over region rules*). Built as one renderer per Symbol block with a **target**, not as copies (`3384f7b` … `da0734a`):

- **Panel** — three sections, in order: **Composition** (shared notice, selection hint), **Fill**, **Region rules** (the list: drag / ⌥↑↓ reorder, on/off, *New random seed*, Delete, lost-cell notes). The quick buttons and *They get* are gone.
- **Fill** — a select named *Fill mode*: **Manual · Rule · Arrange · Pattern**. *Manual* = the Symbol step's **Cell properties** (`cellPropsHTML(pre, {lock})` / `syncCellProps(pre, target)` / `bindCellProps(pre, target)` in `fvs/js/11-symbol-ui.js`; Symbol mounts it with prefix `''` and `SYMBOL_CELLS`, Compose with `fgc-` and `COMPOSE_CELLS` in `17-figure-graph.js`): Selected · Content (*Choose…*) · Shape · Rotation · Flip · Fit · Cover axis · Scale / Size · Colour · Padding — no Lock row (rule order and on/off do that). *Rule* = Symbol's rule select + the rule's own controls (`#rp-<rule>` cloned with an `fgc-` prefix and read through `SYMBOL_RULES[x].fields`, the one description of each rule's params, `engine/11-symbol-ui.js`) + Vary + Seed + **Apply rule**. *Arrange* = Arrange · Fit · Seed + **Arrange** (the content feeding the Figure). *Pattern* (Compose only) = Pattern · Spacing · Weight · Angle + **Apply pattern**. Settings start from the Symbol step's own; with a region rule picked they edit it live, and the button reads **Apply to a new rule**.
- **One region rule per selection** — every Cell properties edit patches the rule whose `when` is this selection (the picked one, else the last cell rule with the same `when`, else a new one); a slider drag is one undo step (commit after 400 ms). The rule is described in the panel's own words: *rows 1–2 × columns 2–4 → Rotation 90° · Contain · Padding 15*. Fields a cell rule has no kind for go on **`do.cell`** (`fitMode · coverAxis · fixedSize · padding · seedParams · anchorX · anchorY`, `engine/16-figure-eval.js` `CELL_KEYS`; `null` = back to the default); a colour from the Palette is stored as `ink` (its place), a free one as `color`. Arrange carries `fit`. `evalFigure` returns `compose.cells` — each cell as drawn — for the panel to read.
- **Gestures** — Symbol's: click selects, drag = marquee (⌘ / Shift adds), click on a selected cell = **Choose content** (the Symbol step's window, `openCellContentOverlay(target)`; *Apply to all cells* hidden), click off the cells clears. That is the whole selection model (Diego, Oct 8: the Row · Column · Similar cells · Range dock tools are removed). The keyboard path stays: arrows move between cells, Space / Enter select (Shift / ⌘ add), Esc clears, then leaves.
- **Floatbar** — Done · Undo · Redo, then Symbol's **Cell fit** (*Fit in cell* until Dec 3, 2026; inline here, not the Symbol step's second layer — Contain · Stretch · Cover · Fixed size · Match cell + Anchor; on the selection, or on every cell when none is selected — the names say which) and **View** (*Show grid* = cell outlines — renamed from *Show loaded grid* in both steps, Oct 8, *Clip to cell* = the Figure node's own Clip, an undo step). Not in Compose: guides, track drag, *Show cover crop* (needs the Figure to draw it), Suggest, Variations, Generate, Clear.
- **Left side = the Library rail** (Oct 8, 2026, `8a35de0`): the node bar is hidden while composing; drag or click a saved item as on the Symbol step (§ Library rail). Dropped on a cell outside the selection it takes that cell only; inside it, the whole selection.
- **A saved Symbol in a Figure's cells** (`a2ec72f`): region rule `do.paste = {name, at: [row, col], entry: {gridModel, cells}, components}` — the Symbol's 4 central cells start at `at`, the rest keep their relative place, the outside is cut (`symbolPastePlan`, recomputed at every evaluation); its Components travel inside the rule (`components`, read by `evalFigure` like the Figure's own). Described *‹n› cells → Symbol: ‹name›*.
- **A saved Set on the cells** (Nov 17, 2026 — O-54, Diego: *an Arrange of its items*): the rail's **Sets** group (`#rail-g-sets`, only while composing: `rt.railTarget.sets` = `composeRailSets`, one tile per Set that has items, its first item's thumbnail, no rename / delete — a Set is edited in its Set node; tile name *Arrange Set in the selected cells — ‹name›*). A click with cells selected, or a drag onto a cell (that cell only, or the selection it is in), adds one region rule `do.arrange = { …arrangeDefault(), live: false, pool: [the Set's items as {kind, name, entry}], set: ‹name› }` — Fill › Arrange's own rule, edited there (its hint says *Places the items of ‹Set›…*); the list reads *Arrange: ‹rule› · ‹Set›, ‹n› items*. The pool is a copy: a later edit of the saved Set does not reach the rule. The engine carries a non-live Arrange's Components into `componentEntries` (`engine/17-figure-nodes.js`). No cell selected: nothing happens, as for Elements. Test `scripts/test-fvs-compose-set.sh` (13).
- **Not built**: the Scale range row under Vary in Compose's Rule; the cover-crop view. C8 (selection tools in Symbol) was dropped Oct 8, 2026.

### 12.6 Export (Phase 6)

- **The Export node** (Output) takes Figures on a list input. Its right panel holds every option (ledger, round 2 #2): *Variations* — all / pinned only / as set up only; *Format* — SVG, PNG, plates (one file per ink the drawing uses — read from its fills and strokes, paper left out — black on transparent); *Resolution* ×1 / ×2 / ×4 (Screen Canvases; a Print Canvas uses its own size and DPI); *Transparent paper*; then *Export n files* and *Send to Figma*. The card shows the summary first (*18 files · SVG + plates · 300 DPI*) and *Export n files*. The floatbar Export selects the Export node — creating it if there is none, wired to the selected Figures (or every Figure); with one already there it wires the selected Figures in.
- **The plan is pure** (`exportPlan(figs, p)` / `exportSummary`, `engine/17`): one entry per file — figure, variation tag, format, scale, plate / ink, paper, the Canvas. The UI encodes each (`encodeFile`, `17-figure-graph.js`): a Print Canvas wraps the SVG at its size in mm with bleed and crop / registration marks (`Organica.printSize`); PNG rasterises through an `Image` at ×scale or at the Canvas DPI, with the DPI written in (`embedPngDpi`); plates via `plateSVG`; files go out through `Organica.plateExport.run`.
- **Checks** — each Figure runs `evalFigure(def, {checks: true})` for its main result; the card carries a checks badge (*Checks pass* / *n checks to look at*), the inspector lists them.
- Tests (`scripts/test-figure-graph.sh`): plan counts (variations × SVG + PNG sizes + one plate per ink), pinned / as-set-up filters, a ×2 PNG at twice the size, a plate keeping one ink in black, a Print SVG in mm with crop marks, a Print PNG at the Canvas DPI with a `pHYs` chunk.
- A Figure wired to an Export node computes even off screen, and an off-screen (stale) result still counts in the plan.

### 12.7 After the audit (Oct 7, 2026)

- **Keyboard** — the graph's shortcuts are off while composing (Compose has its own: arrows, Space / Enter, ⌘Z / ⌘Y, Esc) and the right panel no longer counts as the board (Delete on a panel button used to delete the selected node). Enter on a focused card = its double-click (a Figure → Compose). The panel keeps its focused control across rebuilds.
- **Composition node** — its card shows *‹n› region rules (‹k› off) · ‹first rule› …*; its panel lists the rules and a *Compose ‹Figure›* button per Figure it feeds. A new one goes under the Figure's input column.
- ~~**Similar cells** selects with the rules' own matcher~~ — the tool was removed Oct 8, 2026 (§12.5a).
- **Safe loading** — `Organica.nodeCanvas.repairModel` drops unknown node types, broken wires and wires that close a loop when a graph is loaded or opened, with a notice. A v1 recipe file, or one with hand-placed cells, gets a notice instead of an error or a silently different figure.
- **Content** — a Component in a Figure draws from the copy the node keeps, like an Element (a same-named library entry no longer wins inside the evaluator).
- **Engine** — a node back on screen with unchanged inputs keeps its value and version (no recompute of its variations).
- **Cell fit** applies on built-in Figures (`symbolFit` gives way once the user picks a fit).
- The Library rail is back on Element / Component / Symbol: the node bar's `.org-dock` beat `[hidden]`; `.org-dock[hidden]` now hides it (QA check *rail-reachable*).

### 12.8 Child Figures (Oct 8, 2026)

**Since Oct 9, 2026 (§12.10)** a child hangs off a **Variations** node, not the Figure: its `from` input is wired to the Variations node, it is placed in that node's column, pins live on that node, and a refused Delete says *lower Variations on ‹Variations node›*. Its name is still *‹Figure› · variation n*. Where this section says “the parent’s params”, read the Variations node’s.

Diego, Oct 8, 2026: every variation of a Figure is a node of its own, so it can be wired, exported and changed on its own. Shipped in `91916f6`; Compose on a variation `f5219d3`, inheritance `0ade408`, O-56 (b) `fe7976f`.

- **The node** — type `figure-var` (`fvs/js/engine/17-figure-nodes.js`, registry `meta.hidden`: not in the node bar or the search), overline *Variation*, name *‹Figure› · variation n* (derived from its parent, `nodeLabel`; the Figure itself is variation 1, captioned *As set up*). Inputs: **Figure** (`from`, the parent link, required) and *Canvas · Grid · Palette · Content · Rules · Composition*; output *Figure*. Params `parent` · `slot` · `item` (+ `auto` while the Figure places it). `.nc-node--wide`.
- **Made and removed by its Figure** — `syncChildren()` (`fvs/js/17-figure-graph.js`) after every change (one undo step with it, `commit('sync', {amend})`) and when a graph is loaded: one child per variation the Figure draws (`wantedChildren`: slots 1…Variations−1, or per Set item with *Variations per item*), keyed `childKey(slot, item)`; a child whose slot is no longer drawn goes; a Set item reordered is found by its name. A child can't be deleted alone (`protect`: *A variation goes with its Figure — lower Variations on ‹Figure› instead* / *… or remove the item from the Set instead*). A graph saved before child Figures gets its children on load.
- **Placed** — in a column right of the Figure (its width + `LABEL_ROOM`), one under the other, 24 apart (`restackChildren`), while `params.auto`; a child moved by hand keeps its place; a Figure moved takes its placed children along.
- **Drawing** — `figureVariation(i, p)`: with no own input, the parent's variation as drawn, whole (`v.res` — cells, Compose contexts, inks; no recompute — this is what a child composes on). With own inputs, the variation is drawn again from what the parent drew it from (`v.src` — inputs, extra, params, kept non-enumerable on the variation) with *Canvas · Grid · Palette · Composition* replaced, *Content* replaced, *Rules* added after the parent's, then the variation's change made again (`varyInputs`) with the parent's Keep **plus a Keep for every own input** (Palette → Palette, Grid → Grid, Content → Content, Rules → Cell rules + Rotate & mirror — see *Inheritance* below); the tile caption is then the change actually made, and may read *No change*. Checks run on the parent only.
- **The parent card** shows only *As set up* + *· n variations*; the old Layout row is gone (the `layout` param stays in saved graphs, unread). Pin and *New Figure from this* are on the child's tile (`aria-label` *Pin variation n* / *New Figure from variation n*); pins stay on the parent's params, as before. *New Figure from this* also copies the child's own inputs onto the new Figure (Rules added, the rest replace).
- **Panel** — a full-width **Compose** first (`panel-btn fg-block`, as on the Figure), hint *Variation n of ‹Figure› — ‹change›*, **Select ‹Figure›** (selects and fits the Figure with its children), sub-label *Own inputs* + hint.
- **Export** — the parent's Figure output still carries every variation; Export swaps in each child's own drawing (`withChildren`), so *All variations · Pinned only · As set up only* keep their meaning; a child selected alone exports alone. A child is kept computing off screen when its Figure feeds an Export.
- **Behaviour (Diego, Oct 8, 2026 — ledger §2)**: (a) a variation opens **Compose** (double-click or its panel's Compose): without a Composition of its own it is first wired to its Figure's (shared, the notice offers a copy); with none, the first region rule makes one for the variation only; (c) the parent's output carries every variation, Export draws each from its child; (d) *New variations* redraws the children in place — same nodes, positions and wires. (b) lowering Variations removes the children past the count (their pins stay on the parent).
- **Inheritance (Diego, Oct 8, 2026 — like CSS)**: an input left unwired is inherited from the Figure; a wired one wins, per port (the whole Palette, the whole Content list — not field by field); Rules are added after the Figure's (later wins on the same cells). **Declared beats generated**: an own Palette / Grid / Content / Rules is kept as if *Keep* were on for it, so the variation's change goes only to what you left alone (`figureVariation`).

Also on Oct 8 (same batch): the shared node card puts **ports and body in one row** (`shared/node-canvas.css`, SHARED-COMPONENTS §2d); the **Palette node** has the Paper pattern + *Transparent paper* (O-45 — `palette.ground` → the element's `ground`, drawn by `evalFigure` through the Appearance's own pattern controls; `paper: 'none'` when transparent); the **Grid** title adds *· n cells*; *Bleed is always in millimetres.* with Unit = in and *Margin* in *%* (Figure Canvas and Symbol step).

### 12.9 Rules are a chain (Oct 9, 2026)

Diego, Oct 9, 2026 (plan *Figure rework*, phase B; ledger §2): the rules are wired **rule → rule → Figure**, and the order that applies is the chain's — no longer the order the wires were made.

- **Ports** — every rule node (Cell rules · Component rule · Repeat in grid · Rotate & mirror) has a **Rules** input (`chain: true`, `fvs/js/engine/17-figure-nodes.js` `RULE_IN`); its output is the ordered chain so far (its upstream chain + itself, `chained()`). The Figure's and the Variation's **Rules** input is a single chain input (was a list). `chainOf()` flattens whatever arrives — a chain, a single rule from an older graph, or a list — into one ordered list.
- **Wiring** — a new wire into a chain input that already has one **slots in**: the old source moves to the new node's own free Rules input (`shared/node-canvas.js` `tryConnect`, port flag `chain` — SHARED-COMPONENTS §2d). Dropping a rule onto the wire into a Figure therefore inserts it at the end of the chain instead of replacing it.
- **What the chain means** (`chainPlan()`): a **later step wins**. A Component rule's pose overwrites the turns and flips of the Cell rules before it; what those set besides (empty, filled, scale) stays; Cell rules after it apply on top. Two Component rules → the later one poses. Repeat in grid nodes apply in chain order. A **Rotate & mirror** applies to the Repeat in grid just before it in the chain; with none before it, it **turns and mirrors every Element in its own cell** — the grid, the cells and their places kept (`chainPlan()` turns it into a rule on all cells, `do.turnBy` / `do.mirror`: the turn is added to the cell's own, the mirror flips what the cell has — 'v' left ↔ right, 'h' top ↔ bottom). Diego, Oct 9, 2026 (*it should only rotate or mirror the 36 elements in the grid*); it used to stop the Figure with *needs a Repeat in grid before it*, and a first fix that turned the whole Figure was dropped the same day. Two of them add up (90° + 90° = 180°, mirrors combine).
- **Component rule on any Grid** (Oct 9, 2026, commit 5ad93ac — was Square lattice only) — on a Square lattice, posed through the Component step's own grid build, any size; Radial on an odd grid puts the middle column / row in the right / lower half (no refusal since Oct 9, 2026). On any other Grid (Loom grids, other lattices) each cell is posed by where its centre sits (`spatialCR` in `engine/17`): Radial = its quarter around the grid's centre (a 2 × 2 of quarters); Step turn / Mirror / Checkerboard = a regular lattice laid over the grid, one square per average cell. No refusal (Diego: “the most creative and surprising way”). Checkerboard has *Start at* A · B (was *Swap A and B (start on B)* until Oct 13–14, 2026) and *Flip B instead of rotate* (Cells B hidden while Flip B is on) — UI-COPY §2, O-40.
- **Rhythm on the Component rule node** (Oct 14, 2026; key `oscillator`, as the Component step) — the step's controls on the node's params (`RHYTHM_DEFAULTS` in `engine/03-rules.js`): **Mode** Beat · Two beats · Wave · Connect; Beat = the step buttons (letter F turned) + Remove / Add a step; Two beats = Across · Down · Combine · Angle; Wave = Amplitude · Period; **Row shift** for all but Connect. Posed by `rhythmCells(params, ctxs, cover)` (pure) through `componentCellsFromRule`. **Connect** reads the ink of the Figure's first wired Element (its own orientation applied before the cell's pose — `hooks.elementSideCover(view, seed, appearance, pre)`), measured in the compile, never through a built-in's recipe shortcut, so `evalFigure` stays pure; its node-only controls are **Tile seamlessly**, **Flip too** (the step reads its Flip axis) and **Seed** 1–16 (the step lists all 16). With no Element wired, Connect says *Rhythm › Connect reads an Element: wire a saved Element to the Figure*. On a Loom grid / other lattice the cells' column / row come from `spatialCR` like Step turn.
- **Panel** — the Figure lists its chain under the sub-label **Rules**, first to last (`.fg-chain`, each item a button that selects the node), hint *In the order of the chain: a later rule wins.* Hints on the rule nodes: Component rule *Poses every cell of a Square lattice Grid, any size (Radial: an even number of columns and rows). A later rule in the chain wins.*; Repeat in grid *Several Repeat in grid nodes apply in the order of the chain.*; Rotate & mirror — see the next item.
- **Rotate & mirror — the panel, two modes** (Diego, Oct 9, 2026; commit 5449c89). The mode follows the chain (`repeatBefore()` in `fvs/js/17-figure-graph.js`, the same order `chainPlan()` reads); wiring or unwiring re-renders the panel and every Rotate & mirror card. **On the cells** (no Repeat in grid before it): **Rotation** slider 0–359°, any angle (1° steps since 8db5e85, Oct 9, 2026 — no 30° snap; the cell's turn is kept to 0.01°) · **Flip** — two icon toggles, *Flip horizontal* (`mirror`, stored `mirror: 'v'` → `flipH`) and *Flip vertical* (`mirror-vertical`, `'h'` → `flipV`), both = `'vh'` · **Which cells** (Cell rules' vocabulary, `whenOf()` in `engine/17`, with its number row and ring / sector hints) · **Rotation per cell** (0–359°) + **Counted by** *Cell · Row · Column* (the cell's index / row / column from 0) · **Random rotation** (f1d330c): a slider 0–180° (`randomAmount`) — each cell turns up to ± that, from `mulberry32` of the hidden `seed` and the cell index — and a `refresh` icon button (*Random seed*, disabled at 0°) that draws a new seed; no Seed field, no checkbox; a saved `random: true` = 180°. The turn of a cell = Rotation + Rotation per cell × its count + the random turn, added to the cell's own (`cellTurnOf()` in `engine/13`, used by `16-figure-eval` too; `turnRandom` = `{seed, amount}`, a bare number from before = a full turn); `ruleOf()` carries them as `cells: {when, turnStep, turnRandom}` and `chainPlan()` makes a cell rule of them. **After a Repeat in grid**: Rotation in quarter turns + **Mirror** (the same toggles, *Mirror over the right edge* / *… bottom edge*); a stored turn that is not a quarter turn is a card error (*Rotate & mirror after a Repeat in grid takes quarter turns only — set its Rotation to 0°, 90°, 180° or 270°*), never rounded, and the slider keeps 1° steps (0–359) until it is one; the cell parameters are kept but unused. No panel text in either mode (Diego, Oct 9, 2026). Saved keys `rotate` / `mirror` unchanged; new `which · n · perCell · countBy · randomAmount · seed` (`random` legacy). Variations change it in both modes (§12.10, *Rules describe, Variations explore*; O-59 answered yes).
- **Child Figures** — a Variation's own chain goes after its Figure's (§12.8, *Rules are added after the Figure's*).
- **Older graphs** — `chainRules()` (`fvs/js/17-figure-graph.js`, on load / open) turns several rule wires into one Figure into one chain in wire order; a rule node that also fed something else is copied for this Figure. The built-ins are built as one chain in the recipe's order (`graphFromRecipe`, `engine/17`).
- **Fixed with it** — the Component rule panel stored 1–3 for 90°–270° while the engine reads degrees (a "90°" pose drew 1°); the options are in degrees now and old values are converted in `ruleOf`.
- **Tests** — `scripts/test-figure-graph.mjs`, the rule-chain block (11 checks: order matters, later wins, an empty cell survives a pose, two Component rules, Rotate & mirror alone / before a Repeat / mirror only / 0° all draw with the same cells and shapes, 4 × 90° and two mirrors give the Figure back, two add up, every rule node alone on the default Figure draws (a Component rule on a Loom grid says why), 3 × 3 and 4 × 4 poses, odd Radial and a Loom grid refused, Checkerboard options, migration).

### 12.10 Variations is a node (Oct 9, 2026)

Diego, Oct 9, 2026 (plan *Figure rework*, phase C; ledger §2): “Figure is a container that shows itself; Variations becomes a node with multiple Figures as output.”

- **The Figure draws itself only** — no variation params; a Set's items are mixed over the cells (`compute` calls `figureWithVariations(…, {variations: 1, fanOut: false})`). Its card is the drawing + *‹n› cells*; the *· ‹k› variations* meta is gone. Its panel keeps *Made from a variation — one change fixed* and shows **Add Variations** (`mini-btn`) when no Variations node takes it — it adds one to its right with a fresh seed, in one undo step with its children (`addVariations`).
- **The Variations node** — type `variations` (`engine/17`), label *Variations*, category Rules, pill, icon `variations` (pill ink = its output type, the Figure colour). Input **Figure** (required), output **Figures**. Params `variations` (the variations made, 1–12, default 3 — O-58, Oct 9, 2026) · `changes` (1–3) · `onlyRandom` · `amount` (0–100) · `seed` · `vary` · `pins` · `fanOut` (until Oct 9, 2026: `varyBy` · `keep`, migrated on load by `migrateVariationParams`, see below). It draws again from the Figure's own inputs, carried on the Figure's drawing (`variations[0].src.raw` — before `fixed`), so a variation changes only what Vary allows. Pill body *‹n› variations · 1 change* / *· 2 changes* / *· New seeds only* (n = Variations). Numbered *Variations 1, 2 …*; several on one Figure are allowed, and each child is then named after its own Variations node (O-58, Oct 9, 2026). Panel: *Variations per item* (Set only) · *Variations* · *Changes per variation* · *New seeds only* · *Amount* · *Seed* + refresh (*New variations — pinned ones stay*) · *Vary* · the pinned hint; with no Figure *Connect a Figure — its variations appear beside this node, each saying what changed.*
- **Vary · Changes · Amount** (Oct 9, 2026 — the first level of the Variations rework, plan `variations-first-level`; design-system CONSULT the same day). **Vary** is the positive form of the old *Keep*: `params.vary[k]` = `true` (any parameter of that input) · `false` (never) · an array of parameter keys (only those), per `KEEP_KEYS` (`content · palette · cells · grid · transform`); `settingsOf(x)` (`engine/17`) reads a node's params — or an older `keep` object (pins and `fixed` specs saved before) inverted — into `{ vary, amount }`, and every change function takes the allowed keys (`VARY_KEYS`: Palette `hue` · `order`, Content `spread`, Cell rules `off` · `angle` · `parity`, Rotate & mirror `turn` · `flip` · `per` · `draw` / `mirror` after a Repeat; Grid: the generator's numeric params, `gridVaryKeys(gen)`). The panel shows one row per input with its port colour as a dot (`.fg-vary__dot`, `data-ink` → `--node-ink`), Grid and Palette opening to their parameters (the class-driven disclosure). **Changes per variation** (`changes` 1–3, spec `{ mode: 'changes', changes, seed }`; one change keeps the older `one` spec and key, so older pins match) replaces *Vary by*; **New seeds only** (`onlyRandom`, spec mode `seed`) is the switch that disables Amount, Changes per variation, Palette and Cell rules (a re-seed touches only a Grid's seed, the content spread and a Random rotation). **Amount** (`amount` 0–100, default 50): k = amount / 50 scales how far a change goes — a Grid parameter's span is ¼ of its range × k (at least one step), a hue turn is drawn from `FG_HUE_TURNS` within 30° + 150°·k (k ≤ 1) or at least 60°·k (k > 1), a cell rotation is 5 + 10k … 30 + 60k degrees; on / off, parity, flip and mirror are discrete and unchanged. **At the defaults every spec draws exactly as before** — the same rng calls, the same formulas — so a saved pin comes back identical (`scripts/test-figure-graph.mjs`: *the default settings draw exactly as before Vary / Amount*). A *New Figure from this* now freezes the spec with its settings (`fixed[].st`); older `fixed[].keep` still reads. Migration: `migrateVariationParams` (on load in `variationsNodes()`, and defensively in the node's `compute`) turns `keep` into `vary` and `varyBy` into `changes` / `onlyRandom` (*Several changes* → 2).
- **Series and Table** (second level, phases E + F, Oct 9, 2026 — plan `variations-second-level`; design-system CONSULT the same day) — `params.mode` = `random` (everything above) · `series` · `table`; `params.series` = one or two axes `{ key, from, to, steps }` where `key` is a `kind:key` of `sweepableOf(inputs)` (`engine/17`: the Grid generator's numeric parameters with their range / step, Palette `hue` −180…180 by 15, Cell rules `angle` 90…270 by 90 when a rule has one, Rotate & mirror `turn` [0–359 on the cells, quarter turns after a Repeat] and `per`). `seriesSpecs(p, sweep)` makes the steps — evenly from → to, snapped to the parameter's step (a Table: the first axis across, the second down, row-major); `seriesCount(p)` is the product. A step is a spec `{ mode: 'set', set: { 'grid:cols': 5 }, seed }` — the deterministic branch of `varyInputs`: each key goes through its change function with `only` = that parameter (no rng, Vary and Amount ignored, a value equal to the current one still a record), so captions, records, pins (`pin.set`) and edits work unchanged; `figureGroup` draws exactly the steps — slot k is step k, a pin replaces its own step (no shift), a failed step is an error card (no retry), no identical-drawing dedup — and up to 16 + the base (the panel's count stays ≤ 12 until O-61 e). The node's output carries `sweepable` for the panel. The panel (`17-figure-graph.js`): a **Mode** seg first; Series = the *Variations* count (the steps, capped at the parameter's distinct values) + *Parameter* (`groupedOptions` by `CHANGE_OF`) + *From* / *To* (`.panel-input` + `.panel-unit`); Table = two blocks *Across* / *Down* with *Values* 2 · 3 · 4 (the 4 gated past 12); the Random rows are not rendered in those modes (params untouched; back to Random restores them); `ensureAxes` picks the first sweepable parameter over its whole range when a mode is entered (reading the sweep live from the engine, and storing the row's `label` on the axis so the pill never shows an id; entering Table clamps Values to 2–4 with the product ≤ 12); `seriesMeta()` gives the pill and the panel title their line; `restackChildren` lays a Table's children in rows; `wantedChildren` counts a Series / Table by `seriesCount` and never fans out. Tests: `scripts/test-figure-graph.mjs` (sweepable, set, snapped steps, row-major, a series run with the base kept as a step, a pinned step surviving Random) and `scripts/test-figure-board.sh` *series + table* (the rows, the title, the captions, the 3 × 3 layout).
- **Palette and Content, richer** (second level, phases G + H, Oct 9, 2026; design-system CONSULT the same day, words O-62). New Vary keys, all **opt-in**: `OPT_IN` (`engine/17`) — `vary[k] = true` (the default, “any of it”) never includes them, so every graph saved before draws exactly as it did; a parameter list that names one turns it on (the panel writes the list; exactly the first level's set collapses back to `true`). **Palette** (`changePalette`): *Lightness* (every ink's OKLCH L ± a signed delta in TuneSutra's points, −20…20, contrast-solved with `cwSolve`; sweepable) · *Chroma* (C ± points, −10…10; sweepable) · *Paper* (one step lighter / darker along the paper's own `Organica.color.scale`; not for a transparent paper) · *Another palette* (the inks of another palette of `Organica.palette.library()` with ≥ the ink count — the resolved inks go on the record and on a pin, so it redraws the same whatever the library does later) · *Colourway* (one of the Component step's `buildColourways`, Roles and Current left out — Roles = Ink order; the resolved colourway on the record / pin; caption = the scheme, the note after a comma in the Changes value). **Content** (`changeContent`, the first Element entry of the content, a Set's first Element item; a changed entry drops its `recipe` so the general path draws it — a built-in's recipe path reads neither appearance nor orientation, review B1 — and an identity step leaves the entry as it is): *Spread* (as before — caption now *Content: New spread*: every change is prefixed with its input, Content too) · *Rotation* (0 / 90 / 180 / 270 on the entry's `orientation`; sweepable) · *Flip horizontal* / *Flip vertical* · *Style* (fill ↔ stroke on the entry's `appearance`) · *Stroke width* (1–20; sweepable) · *Scale* (10–500 %; sweepable) · *Item* (a wired Set: one of its items as the whole content — never in a fan-out, `spec.fanOut`; kept on a pin by name). A record may carry `shown` (the Changes value word: *Lighter*, *Tonal, colour 2*, the palette's / item's name, *new*) and `keep` (its resolved value is copied to `pin.edits` by `pinOf`). *Use variation*: an Item becomes the Figure's `onlyItem`; a change of the Element itself (Rotation, Flip, Style, Stroke width, Scale) is **refused with a notice** — a saved Element is never edited — *use New Figure from this instead*. The Vary rows: **one rule** — a row opens to its parameters when more than one applies to this Figure (`applies` in the panel: Ink order with > 1 ink, Paper with a colour paper, Spread with > 1 content, Item with a Set of > 1 items and no fan-out, the Element keys with an Element, Angle / Odd-even with such a rule, Rotate & mirror's keys by its mode); the Series select groups Content too. Tests: `scripts/test-figure-graph.mjs` (each key, the default unchanged, a pin keeping another palette's inks, Item never in a fan-out).
- **Add Variations on a variation** (Phase C, Oct 9, 2026) — a child's output carries `src` = its own *varied* inputs (`figureVariation`'s `one(f, label, src, changes)`: the parent's inputs with the variation's change applied and the child's own wired inputs, `extra` with its content spread, the params without `fixed` / `onlyItem`; `raw` = the same), so a Variations node wired to a variation draws around *it* (its base is the variation, every level varies its own). `figOf()` accepts a `figure-var`; `wantedChildren()` makes no fan-out around a variation; children of a nested node are named after that node (`nodeLabel`, O-60 e); their tiles carry *Pin* only — `variationAction` refuses *use* / *from* with a notice (first-level verbs); the variation's panel ends with **Add Variations** (`addVariations(child.id)`, O-60 c). Test: *a Variations node on a variation draws around that variation*.
- **Changes as records, edited by hand** (Phase D, Oct 9, 2026) — every change function returns a record `{ kind, key, label, value, from?, text, edit }` (`edit` = `{ type: 'number', min, max, step, unit? }` or `null`); `varyInputs` returns `changes` beside `label` (the label is the records' texts, each prefixed with `CHANGE_OF[kind]` except Content, joined with ` · `), and every variation object carries `changes`. A spec may carry `edits: { 'kind:key': value }` — the change function draws as usual (the rng consumed exactly as without the edit, so the other changes stay) and then takes the edited value (`editOf` / `snapTo`). The variation's panel lists the changes (`Changes`, one `ctrl-row` each with the input's dot; a number input for an editable one, `aria-label` *‹Input›: ‹parameter›*); `editChange()` (`17-figure-graph.js`) pins the variation if it is not pinned and writes `pin.edits[key]` — the pin's spec is rebuilt with its `edits` in `figureGroup`, so New variations keeps the edited one, *Use variation* replays the spec with its edits (`useVariation`), and *New Figure from this* freezes them (`fixed[].edits`). Edits are by `kind:key` (each kind is used once per variation), so a change of Vary / Amount that re-maps the draw keeps an edit whose change still exists and silently drops one whose change is gone. Tests: *changes come as records*, *an edit by kind:key replaces that value*, *a pin with an edit draws the variation with the value set by hand*.
- **Captions say the input they changed** — `CHANGE_OF` prefixes each change with its input's name (UI-COPY §2): *Grid: Columns 7*, *Palette: Hue +30°*, *Cell rules: …*, *Rotate & mirror: …*.
- **Rules describe, Variations explore** (Oct 9, 2026, commit b94ccfe; ledger O-59 closed) — a change adjusts the rules already in the chain and never adds one (`RULE_POOL` removed): `changeCells` turns one rule on / off, changes its angle or swaps odd ↔ even; `changeTransform` varies Rotate & mirror in both modes — on the cells a turn of 15–90° either way, one flip on / off, Rotation per cell or a new random draw; after the last Repeat in grid a quarter turn or a mirror. *Vary by: Seed* also redraws a rule's Random rotation (*Rotate & mirror: New random draw*) unless *Keep: Rotate & mirror*.
- **Use variation** — a `check` icon button on every variation tile (*Use variation ‹n›*): `useVariation()` (`17-figure-graph.js`) replays the variation's change (`varyInputs`, over any `fixed` changes) and writes it back — the Grid's / Palette's own parameters (a shared one changes for every Figure it feeds; a Palette loses its `source` link), each rule node by its place in the chain (`writeRule`), the Figure's `contentSeed` — then drops `fixed`; one undo step (`use-variation`), notice *‹Figure› now uses ‹variation› — changed: ‹…›*.
- **Children** — `figure-var` nodes hang off the Variations node (`variationsOf(fig)`, `sourceOf(child)`, `parentNode(child)` = the Figure that node varies), stacked in its column; *Pin* and *New Figure from this* on their tiles as before (the new Figure copies the Figure with the change fixed). A child can't be deleted alone: *A variation goes with its Variations node — lower Variations on ‹node› instead* (… *or remove the item from the Set instead*).
- **Export** — a Figure exports itself; a Variations node exports all its variations (*All variations · Pinned only · As set up only*, `withChildren`).
- **Older graphs** — `variationsNodes()` (on load / open, after `chainRules()`): a Figure saved with Variations > 1 gets a Variations node with its settings, its children and the Exports that took its variations move to it; one notice for both migrations (*The Rules of one Figure are now a chain; one Figure’s variations are now a Variations node — drawing as before*).
- **Tests** — `scripts/test-figure-graph.mjs`: *a Figure draws itself only*, the variations migration.

## 13. Step boards (Oct 2026)

Element, Component and Symbol each sat on an **infinite board**, the way Figure does — migrated from the
prototype `fvs/_proto-board/` (branch `proto/step-boards`, Oct 10–11, 2026) in October 2026. Since Dec 3, 2026
(Element and Component one step, §2) the **Generated components sit on the Element board**, each area to the right of
its Element, and the Component board keeps only Component Edit's single view. The board is
`fvs/js/16-board.js`; the three steps' own boards are `fvs/js/18-step-boards.js`; the markup is the tier
views' own (`fvs/index.html`, `.fvs-board-stage` = node-canvas's `.nc-stage`, `.fvs-board` = `.nc-board`);
the CSS is the *step boards* block at the end of `fvs/fvs.css`.

**Every board**
- `Organica.createZoomPan({infinite, panAlways})` on a size-0 board, as `Organica.nodeCanvas` does. The wheel
  zooms around the cursor (captured before a sheet's content sees it); **Space / ⌥ + drag** or the
  **middle button** pans; **Shift+1** fits everything, **Shift+2** the selection (or the step's main sheet).
  The fit keeps clear of the left dock, the floatbar (both measured) and the HUD.
- **Sheets**: a label above each (node-canvas's `.nc-frame__label`, a constant size on screen) — drag it to
  move the sheet, click it to select (⌘ / Shift add), Enter / Space on it selects too, then the arrow keys
  nudge it (Shift: by ten). **Linked sheets** are one group: selected and moved together, one ring
  (`.fvs-board-ring`) round all of it. A click on the bare board clears the selection.
- The view and the sheet positions are kept per step, per browser, per Project since Nov 26, 2026 (§14): `localStorage['organica.fvs.<pid>.board.<step>']`, was `organica.fvs.board.<step>`
  (the prototype's `organica.fvs.proto.board.<step>` is read forward when the new key is missing, and left).
- **The HUD** (`.fvs-board-hud`) sits fixed above the board: the Edit toolbars, the empty notes.
- **A single view** (double-click): the step's classic page — the same markup, laid out by
  `.tier-view.is-single` (no DOM moved). *Back to board* or Esc return; Esc leaves an inner state first
  (Choose content, then Edit, then the single view).
- **Mouse**: `Organica.nodeCanvas.chordShim` (exported for this) on each step, the Library rail panel and the
  floatbar — a mouse that reports a side button held sends no `pointerdown`.
- **Symbol's cell grammar** for any set of cells (`cellEditor`): click is the step's own; a **marquee** (tested on
  the real outline for Element parts, `shapeInRect`), ⌘ / Shift add; a **second click** on a picked cell =
  choose. A drag's own click is eaten only within 100 ms and only inside the area where it ended
  (`swallowNextClick`) — never a flag left for the next real click.

**Element board**
- **Several Elements**, one under the other. Each is a group: its **name**, its **Views** strip (the seven
  orientations, the width of a square sheet), its **sheet** (a rectangle Element's is its box — §3a′). The one being edited is the live panel — `#element-frame`
  and `#seed-preview`, in `#board-live-element` / `#board-live-views`; the others are drawn from their snapshot
  `{seed, app}` (`seedForSnapshot` + `getElementAppearance`, what a saved Element keeps). A click on another
  Element stores the active one and opens the clicked one (`applyElementSnapshot`); a click on one of its Views
  opens it at that view. Component and Symbol use the active one.
- **A Palette per Element** (O-67 c, Diego, Oct 11, 2026): each Element keeps its own Palette — inks, Colour by,
  Paper colour — as `palette` on its row in `fvs-elements` (the Paper pattern was already in `app.ground`). The live
  `state.colors / colorRule / paperColor` is the edited Element's, so Component, Symbol, Figure, exports, Colourways and
  Divide read it unchanged; switching Element applies the other's Palette (`applyPalette`), and the other Elements'
  sheets and Views are drawn in their own (`withPalette`). Saved with the list, so a reload keeps them (before, the
  Palette was never saved). A **New element** and the one **Clear board** leaves start black on a transparent Paper (Diego, Dec 2, 2026 —
black on white until then, O-68 a, b); an
  Element saved before has no `palette` and loads black on white. The other Elements' Palettes are listed first in the
  Palette's **Pick from a palette** menu, each by its Element's name (`opts.palettes` → `hooks.elementPalettes`), one
  per distinct set of inks. A change on one Element never touches the others (O-68 c).
- **Name**: made by itself — the saved Element's name when its drawing is in the library
  (`savedElementBySig(tileSig(orientedElementTile(0,…)))`) unless that is itself a made one (a shape or rule and the
  time it was saved, `autoName`), otherwise an **organic name** of its own (Diego, Dec 4, 2026 — it was its shape's,
  *Stack*, until then): `organicName(id)` in `18-step-boards.js`, a plant or material of the woods and the shore then a
  part of a living thing (*Moss spore*, *Cedar husk*, 24 × 24 words), drawn from the Element's id by a hash — the same
  Element always the same name, nothing stored for it — and never one another Element on the board shows. Boards of
  before move forward on load (a shape's name, *Element n*, a made library name → organic; a name typed by hand stays);
  an Element opened from the library under a made name takes an organic one. Double-click it (or F2) to rename; from
  then on it is kept; an empty name goes back to the made one.
- **Zoomed out** (Dec 4, 2026): a section's title keeps its size on screen but never runs wider than its section (an
  ellipsis, `--frame-w`); an area's *Generated components* label grows only up to 2.5× (`AREA_LABEL_MAX`, the room kept
  between the Element and its area), then gets smaller on screen — never over the Element; the corner handles lie in a
  layer over the sheets (`.fvs-board-handles`), so a neighbour's title never covers them.
  The active one reads *‹name› · editing*.
- **New element** (Dec 4, 2026, O-125 — as New symbol): the floatbar's **+**, first in the **Board** group
  (`#btn-element-new`); it adds a **Square** — a full-cell `roundedrect` at its controls' defaults (Width / Height 100,
  Rounding 0, its extras), the opening shape settings otherwise, no layers or parts (`BLANK`) — under the lowest
  Element, lined up with it (`belowLowest`), edits it and fits the board. From an Element's single view it goes back to
  the board first. *History*: until Dec 4, 2026 New element was an empty sheet of the pile under the lowest Element
  (`#board-new-element`, `.fvs-board-new`, removed) and added a fresh **Arc** (Diego, Oct 11, 2026: an Arc until
  Freehand is improved; O-67 b had asked for a blank Element).
- *(Inks — a tray of the Palette's inks beside the Element being edited — was removed from the board, Diego, Oct 11,
  2026: parts are inked in the panel.)*
- **Colour groups** (Diego, Oct 12, 2026; design-system CONSULT + REVIEW; plan `fvs-colour-groups.md`, phases A + B — Component cells later): layers that **change colour together** in the colour variants, so the form they make stays one form — **colour only**, geometry and transforms untouched. **On the Element**: select two or more layers of one kind (rows: **Shift-click = a range**, **⌘-click = one by one**; parts: also on the board) → **Group** (a row at the top of the Layers section; `aria-disabled` until ≥2 — no hint, Diego Oct 12; *A colour group takes parts or layers, not both* only for a mixed selection); **Ungroup** frees them. Grouping leaves the Element's inks as they are. A layer is in one group at most. Members are **linked by a bar on the left in the group's colour** (`--grp`, joined across consecutive rows; a hairline in --border-strong when the ink is under 3:1 against the panel) and carry a numbered chip (the group's ink; a click picks the whole group, hover / focus lights its rows and parts). **On the Component step** (Diego: *the rules go on the Component page*): under *Layer colour variants*, one **rule per group** — **Same ink** · **Tonal** (the group's ink on its scale, the top layer lightest — a variant value `{ink, tone}`) · **Shift together** (the members keep their differences) — disabled (not hidden, O-60) while *Layer colour variants* is off — used by Generate's colour variants (a group = one unit; divided: the turns; plain: n^groups × (n+1)^free). Saved with the Element (`layers.groups[id] = {name, n, rule, ink}`, `l.group`). *One ink per part* skips the members. The Division's old *Ungroup* is **Make plain layers**. The parts are rows of the Layers list like the others — the Division's header in the list (*Polygon · Fan · 6*) went (Diego, Oct 12); the Division shows in *Divide into parts*. **Selection** (debug Oct 12): picked rows tinted in --tool, the header counts them (*6 · 4 selected*); picked parts get a crisp 2px --tool outline; with two or more picked the one-layer settings step aside (*Select one layer to place or style it*).
- **Parts** (on the board): a click picks a part, a marquee picks the parts whose outline it crosses **or that it lies inside** (a drag inside one big part — fixed Oct 11, 2026); ⌘-click adds or removes. The innermost hit wins: a press on a part never selects the Element's group, so Delete acts on the part; with a group selected (its name), Delete acts on the group. **Delete** on picked parts
  removes them from the Element (O-67 e, Diego, Oct 11, 2026 — not a join: *join* = Division back to *None*): their keys go on
  `parts.removed`, so `syncPartLayers` parks them like a part the source lost; one part always stays (hint *One part stays —
  choose None in Division to join the parts*); ⌘Z / Undo brings them back (the Element board's undo); another Division
  or count starts whole again.
- **Delete** on a selected group removes that Element — the one being edited too (editing moves to the nearest Element left; Diego, Oct 11, 2026) — never the last one. **Undo** (⌘Z, or the floatbar's Undo beside Clear board) brings it back — up to 20 steps for Delete, Clear board and **every edit to the Element** (since Oct 26, 2026: a change to its shape, look, layers, parts or Palette that settles — 500 ms after the last input or click, so a slider drag is one step — keeps what the Element was before it; ⌘Z right after a change undoes it; a step taken on another Element opens that Element; Diego: *sull'element metti i comandi cmd z e undo*); ⌘Z stays the drawing's while a Freehand has points to undo (a blank one leaves it to the board); the Element being edited keeps what was done to it since (Diego, Oct 11, 2026).
- **Clear board** (floatbar eraser in the **Board** group, hold to confirm): every Element goes, one fresh **Square**
  is left (an Arc until Dec 4, 2026); disabled when there is nothing to clear (one Element, a fresh Square, **no
  Components** — Dec 4, 2026). Undo brings them back, as Component's Clear board.
  Since Dec 3, 2026 it is the step's **one** Clear board: it empties the **Components** too — the Element left gets an
  empty set of its own (`gallery = {components: [], auto: false…}`), not the starter set — and one ⌘Z brings Elements
  and Components back together. The Component's own Clear board (`#btn-board-clear-component`) shows only in Component Edit.
- **Each Element is a section** (Dec 4, 2026 — FigJam's sections, Diego; design-system CONSULT + REVIEW the same day;
  replaces the same morning's *Components beside it*, the area that followed by `repPos` and the link wire, O-124).
  A section = the Element's **Views**, its **sheet** and its **Generated components** area **right under it**
  (`AREA_GAP` 64 board units below the sheet, its label included; `layoutAreas`, `18-step-boards.js`), drawn as one
  **filled frame** behind them: `.nc-frame.nc-frame--filled.fvs-board-section` (`shared/node-canvas.css`), in a layer
  prepended to the board (`.fvs-board-sections`, under every sheet, `pointer-events: none` — a press goes through to
  the board), redrawn wherever the rings are (`B.onRings` from `drawRings`). The frame's margin is `SEC_PAD` 40 board
  units (= `--space-6` × 2.5 in `fvs.css`). **The title** (FigJam's look, Diego, Dec 4, 2026, night) is the Views'
  own label (`.nc-frame__label`, still the button that drags, renames and carries *· editing*) given
  `.nc-frame__label--title` — a pill (`--panel`, `--border-strong` edge, `--fs-xl`, `--ink`) floating up and left of
  the frame's corner, clear of it (`TITLE_UP` 56 board units = `--space-6` × 3.5; `sectionBox` returns its top as `t`,
  and `unstack` / Tidy up space the sections by it). The section's background is White (`--paper`) or a very light
  tint; its edge `--border-strong`. The area's label says only what it holds: **Generated components · ‹n›**.
  - **A selected Component** (Dec 4, 2026, Diego's *A + C · S1*): an `--ink` ring 2px on screen at any zoom + a faint
    `--ink` 6 % plate round the tile, no grey fill, `aria-pressed`; tiles `--space-7` apart both ways; captions at screen
    size past the pile, hidden below zoom 0.5 (their text in the tooltip), the rows' height unchanged by the zoom. Saved = the ✓
    circle only (the 3px `--tool` border dropped, Diego).
  - **Moves as one**: a drag or an arrow nudge on the Element, its Views or its area carries the other two
    (`B.carry` in `16-board.js` — carried along, **not selected**: a press on a Component never selects the Element).
    After a move, sections that overlap are **pushed down** (`unstack`: a section that touches one above it moves
    below it by `SEC_GAP` 160, the ones under it follow). `sheetBox` measures where a label really stands (a tab sits
    up and left of its sheet). The old `repPos` / `galPos` are left in place, unread.
  - **Selected** (any of its three sheets selected): the frame turns `--guide` blue and the sheets' own rings hide on
    the Element board (`.fvs-board-ring`, not in the single view) — the blue frame is the selection. **Four square
    corner handles** (`.fvs-section-handle`: `--ink` edge on `--paper`, black on white in both themes — their box is `data-theme="light"`, O-129 c, Dec 10, 2026; `nwse-resize` / `nesw-resize`) make the section **bigger, never smaller
    than what it holds**: the room past the content is saved on the Element as `sectionPad {l, t, r, b}` (board units,
    absent = none), one Undo step per drag; sections pushed apart after it (`unstack`).
  - **Section colour** — a **dot at the right end of the title** (`.fvs-section-colour`, on every section, not the
    floatbar; FigJam's): six keys — **White** (the default, `--paper`) · **Lilac · Yellow · Mint · Blue · Pink**
    (`--section-*`, `shared/tokens.css`, very light tints, **the same in both themes** — a light work surface, White white in dark too (O-129 a, Dec 10, 2026; the frame is a light island, and what stands on it — the Views' and the Components area's body, the area's label — is painted in its colour with the light palette: `sectionSurface` / `.fvs-on-section` in `18-step-boards.js`), text `--ink`); saved on the Element as
    `sectionColor` (the key, never the hex; absent = white). The dot is a button named *Section colour: ‹Colour› —
    ‹Element name›*; it opens a flyout (`Organica.popover`) with a `role=radiogroup` *Section colour* of six chips. A new
    section is White. The morning's keys map forward on load (red → pink, orange → yellow, green → mint, violet →
    lilac, grey → white).
  - ~~**Hide contents**~~ — **removed Dec 4, 2026, night** (Diego: *we don't need it*), with the floatbar's whole
    *Section* group (`#btn-section-colour`, `#btn-section-fold`); a saved `folded: true` is no longer read.
  - **Tidy up** (Board group, `#btn-element-tidy`, icon `tidy`): the sections in a grid in reading order of where they
    stand — `ceil(√n)` columns, each column as wide as its widest section, each row as tall as its tallest,
    `SEC_GAP` between — then the whole board in view.
  - Tidy up, a colour change and a corner-handle drag each push one step on the Element board's Undo; Delete on a selected
    section removes the Element as before. The single view hides the sections.
  Shift+2 / the step's focus fit the edited Element, its Views and its area (`G.fitFocus`).
- **The focus picks the panel and the floatbar** (Dec 4, 2026; §5 *Where the controls sit*): a press (or the keyboard
  focus) on an Element's sheet or Views = the Element's sections and actions; anywhere in its Generated components
  area (label, candidate, empty note) = the Component's; an empty press keeps the last. The panel's first line says
  which: *‹name›* / *‹name› · Generated components* (`#element-focus-state`, `role=status`). Generate components
  brings the Components into focus; New element and Clear board the Element. Export follows the same focus.
- **One Undo** (Dec 3, 2026): the floatbar's Undo / ⌘Z on the Element step steps back the **newer** of the Element
  board's last step and the Components' (Generate, Add, Clear, Colourways, Save as new component), each step stamped
  with its time (`t`; `componentUndoTop`, `undoComponents`). Enabled while either history has a step.
- **Single view**: double-click the Element (the second press, not `dblclick` — the first click redraws the parts),
  or Enter on it (focusable, *‹name› — double-click or press Enter to open*) → the classic Element page: *Back to board*
  at the top (focused), the Views, the hint, the sheet — a view, nothing more; the part the first press picked is
  dropped. Back to board / Esc return.
- **Where the list lives**: the user's account — `Organica.store('fvs-elements')`, one row per Element
  (`{name, custom, seed, app, n}` keyed by its id) + the row `board` (`{active}`); signed out, that store's local
  cache. Written a moment after each change (and on `pagehide`), `pull()` at boot, drawn again on `onSync` (the
  Element being edited stays as it is here). The prototype's list (`organica.fvs.proto.board.element.items`) is
  read forward when the store is empty, and left in place; an Element without a shape is dropped. The model is
  `state.elements` + `state.activeElement` (engine).

**Component board** — since Dec 3, 2026 it keeps only **Component Edit's single view** (`setTier('component', {edit: true})`);
the Generated components below are drawn on the Element board (`addSheet(G, 'gallery', …)`, `G = elementBoard`). The
bullets below still describe how they draw and behave.
- **Drawn layer by layer** (Diego, Oct 12, 2026 — a debug of the generation: a layer moved out of its cell, Y −64, covered the neighbour cell's upper layers, cells being drawn one after the other; it looked like the layer order changing with the turn): a Component of a plain-Fill stack is drawn **every cell's lowest layer first, then the next** (`layerPasses`, SVG + Canvas), so a lower layer reaching into the next cell stays under its upper layers; masks / subtract roles and cells with their own content keep the cell-by-cell drawing. Pixel-identical where cells do not overlap (the regression's 5 changed markup hashes were rasterised before / after: identical). **Clip to cell** (Grid section, under Gap; Oct 12): each cell cut to its own frame (`cellcut-*` clipPaths / a canvas clip) — kept with the Element's Generated components and in a saved Component (`clip: true`).
- **Layer colour variants on a divided Element** (Diego, Oct 12, 2026 — a Polygon in 8 parts × 6 inks gave 7⁸ = 5,764,801 combinations, the first 512 shown, a jumble): **off by default** for a divided Element, kept on its Division (`parts.layerInks`, saved with it); **on**, it gives **one variant per ink** — every part's ink moved along the Palette by 1, 2, … (a part on the cell's colour stays), duplicates dropped — instead of every combination (`partInkTurns`, engine/06). Elements with plain layers keep every combination as before.
- **Drawn only when shown** (Oct 11, 2026, Diego: *the Palette is very slow when I change the Paper colour on Symbol*): `renderGallery` draws the Component list only while the Component step shows (the Element step since Dec 3, 2026) (or Component Edit) — off it, every Palette / Paper / shape change used to rebuild the hidden list (33,280 nodes with layer colour variants + a Paper line pattern). `setTier` draws it when the step shows. Measured, 128 Components + a Paper pattern: 10 ms → 3.5 ms per Paper change on Symbol, 0 thumbnails rebuilt (was 128 per change).
- **One *Generated components* area per Element** (O-67 d, Diego, Oct 11, 2026 — *it is not a gallery but the Generated
  Components: each Element, by its rules, generates a number of possible Components*). Labelled *‹Element name› ·
  Generated components* (the edited one *· editing*), one under the other in the Element board's order (since Dec 3, 2026
  on the Element board, the Element thumbnail hidden there; since Dec 4, 2026 under its Element in the Element's
  section, labelled *Generated components · ‹n›* — the name is the section's tab — *Each Element is a section* above); each starts
  with a **thumbnail of its Element** (double-click / Enter / Space → that Element on the Element board, centred and focused) and
  the Element sits centred on its list, one thumbnail-width clear of it, captioned *Element* (the baseline — Diego, Oct 11); it
  lays its Components **4 across**, as many rows as needed, at 2× (`galleryZoomTo(2)`). One item is a **Component**
  (*candidate* only in code). The edited Element's area is the live `#board-gallery`; the others are drawn from their
  Element's snapshot — its seed, appearance, Palette and **cell shape** (`componentThumbMarkup`, `withPalette` /
  `withAppearance`, `onCellShapeOf`: the grid, starter set and thumbnail box on that Element's cell shape — the floatbar's
  cell shape belongs to the edited Element and redraws only its own Components, Diego Oct 11).
  Each Element keeps its set as `gallery = {components, selectedId, explicit, auto, sig}` on its row in
  `fvs-elements`, so **a reload keeps them**; switching Element swaps the live `state.components`, so Generate,
  Component Edit, colourways, *Save all to library* (the edited Element's set only — Diego) and export act on the
  edited one. A click on another area's Component edits its Element and selects it; a double-click opens Component
  Edit. An Element never filled shows the **starter set** (today's behaviour — Diego: *keep it for now*).
  **Clear board** clears **every** Element's set (Diego: *keep Clear board (all)*), one ⌘Z step brings them all back;
  a ⌘Z step taken on another Element's set edits that Element first. Measured (headless, 16 Components each):
  10 Elements = 160 thumbnails, 30 = 480 — 60 fps pan / zoom, the step opens in ~240 ms, a switch ~45 ms,
  Generate ~30 ms.
- **No hints** (Diego, Oct 11, 2026): *Choose a Division to divide the shape* and then *Click a part to select it · drag to
  select several · ⌘-click adds or removes* were both removed; `#element-edit-toolbar` stays hidden.
- **Landing** (Diego, Oct 11, 2026): the first visit of the Element step in a page load zooms on the first Element only
  (its sheet and Views, `B.firstFit`), **centred on the stage** (`fit(ids, { centred: true })`: the dock / floatbar margins
  mirrored on the other side), not the whole board and not the last saved view; Shift+1 still fits everything. The edit toolbars' outline buttons are filled `--paper` on the board (never an empty outline).
- **Double-click a candidate** (or **Enter** on the selected one; no pencil since Oct 11, 2026) = **Component Edit** in its single view (toolbar, part colours,
  sheet). On its sheet: cells by click, ⌘, marquee; a **second click** on a picked cell opens **Choose content**
  with the Seeds and **Empty** (`openCellContentOverlay({ seedsOnly, count, apply, done })` — an Element tile carries its
  `seedParams`; Empty since Oct 14, 2026); a saved Element dragged from the rail onto a cell, or the selection (`setRailTarget({ apply,
  cellSel })`); **Delete** empties the picked cells (`cell.empty` — nothing drawn, still selectable; Tropism Phase 0, Oct 14, 2026).
- **Clear board**: FVS's `clearGallery`, so ⌘Z brings the candidates back (in Component Edit only since Dec 3, 2026; on
  the Element step the one Clear board above clears Elements and Components).
- A further Component model is to be reviewed after this migration (Diego, Oct 11, 2026).

**Symbol board**
- **A placed Component drawn as on its own step** (debug Oct 12, 2026): its saved *Clip to cell* cuts its cells (`nestedClip`), **each Component is always drawn layer by layer inside itself** (also with Blend Normal = interleave, the usual case — Oct 13: the first fix skipped it there), and with no Overlap look (Blend *under*) the Symbol draws every Component's layers **layer by layer across all cells** — `layerPasses` per Component; pass 0 in the cell loop, passes 1… after it (SVG `upper[]`, canvas `laterCanvas`). With an Overlap look (interleave / Multiply) the cell-by-cell order stays. SVG and PNG agree (the same ~3 % of anti-aliased edge pixels differ as before).
- **The working Symbol is kept across reloads** (Diego, Oct 11, 2026 — it lived in memory only; one row per Symbol since Oct 27, below): its grid and Canvas, cells, pool, Arrange and rule settings, clip and overlap, in the user's account (`Organica.store('fvs-symbol-work')`, row `current` until Oct 27; signed out = this browser's cache), saved 600 ms after a redraw and on `pagehide`, restored at boot (the account's copy after `pull()` while the page's Symbol is untouched). **Not** its colours, Paper or look — those are the edited Element's (O-67 c); a saved Symbol in the library still carries its own. The unsaved-work guard (`Organica.dirty 'fvs-symbol'`) is no longer set: a reload loses nothing.
- **Several Symbols** (Diego, Oct 27, 2026 — *"creazione di più board symbol come abbiamo in element per gli element"*):
  the board holds a column of Symbols, as the Element board holds Elements. The one being edited is the live
  `#board-symbol` (sheet id `sy-<id>`), the others are static sheets drawn from their snapshot
  (`.fvs-board-symbol--static`, `symbolEntryThumbSVG` with their own Palette); a click on one edits it. Each keeps its
  own grid and Canvas, cells, pool, Arrange and rule settings, clip, overlap and Palette (`work` = the row above, from
  `buildSymbolLibraryEntry`). **New symbol** (the floatbar's `+`, `#btn-symbol-new`, in the group *Board* first in
  `#fb-symbol-actions` — Dec 3, 2026; before it, a *New symbol* sheet `#board-new-symbol` stood under the lowest) adds one
  under the lowest with the edited Symbol's grid, every cell empty, on the edited Element's Palette. Names *Symbol 1, 2…*,
  renamed by double-click / F2 (` · editing` on the edited one when there are several); the rename field takes the
  label's place at `--fs-large`, as wide as the name (`input.size`), on the Element board too (Dec 3, 2026 — it sat above
  the label, clipped and under the step bar). Since Dec 4, 2026 the name is the Element sections' **title pill**
  (`.nc-frame__label--title`, the same size on screen at any zoom, over the sheet's corner, clear of the % labels; Diego:
  *allinea il title del symbol a quello usato in element*); *Variations* keeps its plain label. **Save to library** (`save` icon, `#btn-symbol-save`, same group; Dec 3,
  2026) writes the open Symbol under its board name (`saveSymbolAs(name, into)`, `11-symbol-ui.js`) and keeps the entry it
  wrote in the Symbol's row (`saved`): later saves replace that entry, also after a rename on the board (the entry keeps
  its first name; Figures and cells that use it by name follow); a name another entry holds becomes *‹name› (2)*. Off,
  *— no grid yet*, with no grid (`syncFitAnchorUI`, `08-symbol-grid.js`). Notices *Saved to library as “‹name›”* /
  *“‹name›” replaced in the library*. **Delete** on a selected sheet (selected by its name; selected cells win:
  Delete empties them) removes it — the edited one too, editing moves to the nearest; the last one stays; **Undo**
  (`#btn-board-undo-symbol`, ⌘Z, third in the *Board* group since Dec 3, 2026) brings it back. Variations sits beside the edited Symbol (its Suggest: cleared on a
  switch). Store: one row per Symbol `{name, custom, work, n, saved?}` + `board: {active}` in `fvs-symbol-work`; the row
  `current` is still written (the edited one's work — what an older page reads) and, when it is the only row, read
  forward as *Symbol 1*. Figure and *Save to library* read the edited Symbol (the live `state.symbol*`), as
  before. Test: `scripts/test-fvs-symbol-boards.sh`.
- The Symbol sheet (`#symbol-frame` at 900 board units) with Suggest's variations as sheets beside it
  (§6a, *Variations*); a click adopts one. Selection, marquee, rail drop and track drag work inside the zoomed
  board; the % labels are placed again on every zoom (`renderTrackLabelsOverlay`, scaled by 1 / zoom).

**Hooks** (earlier files → 18-step-boards.js): `boardElementDrawn` (end of `renderElementFrame`),
`boardGalleryDrawn` (after `renderGallery`), `boardComponentEdit(on)` (enter / exit Component Edit),
`boardTierShown(tier)` (end of `setTier` — the first visit restores the saved view or fits).

**Tests**: `scripts/test-fvs-boards.sh` — real mouse and keyboard over CDP, a clean mouse and one with its side
button held: pan, zoom, fit, group drag + ring, add / switch / rename / delete, parts marquee, ink click + drag,
the single views and their Esc order, Component Edit's marquee / second click / rail drop / Delete, Clear board
held on both boards (⌘Z on Component), the Symbol's variations and % labels. Pre-commit (FVS UI, node-canvas,
core) and CI. `scripts/test-fvs-qa.sh` checks the three stages.

**Dec 3, 2026 — Element and Component one step** (ledger §2 2026-12-03; open: O-120 – O-126). **Decided (Diego, Oct 11, 2026 — O-66)**: the Component area stays **Gallery** *(amended the same day: **Generated components**, one per Element — O-67 d)*; the Element board has undo; the panel's button reads **Clear board**, as the floatbar's. Still open: the small sheets' pile (≥ 120 px pile, outline below — Diego's visual test). Ledger: `docs/DESIGN-DECISIONS.md`.


## 14. Projects (Nov 26, 2026 — ledger O-67 a)

A **Project** holds **the boards**: the Element board (each Element with its Component gallery), the Symbol board,
the Figure being edited, and the board views. The **libraries stay shared** by every Project: saved Elements,
Components, Symbols, Assets, the named Figure graphs, Sets, rules, photos, palettes (Diego, Nov 26, 2026). It serves
work that is completely different and work that has grown too large: only the open Project is loaded.

**Where it lives** (`fvs/js/project.js`)
- Each board store carries the Project's id: `fvs-elements@<pid>`, `fvs-symbol-work@<pid>`, `fvs-figure-work@<pid>`
  (`{ current: {model, name, savedAt} }`, was `fvs-figure.__current`). They use `shared/store.js`'s **IndexedDB
  backend** (`Organica.store(tool, { backend: 'idb' })`, `shared/idb.js`): the cache is memory + IndexedDB instead
  of localStorage (no 5 MB quota), and the account rows are as before (Supabase `presets`, one row per key).
  `read()` / `write()` stay synchronous: `Organica.store.preload(tool)` fills the memory copy first.
- A put cut off by the page closing is not lost: on `pagehide` the newer copies go to `localStorage['<key>.pending']`,
  moved back into IndexedDB on the next load.
- Board views: `organica.fvs.<pid>.board.<step>` and `organica.fvs.<pid>.figure-view` (per browser).
- The index `Organica.store('fvs-projects')`: `{ [pid]: { name, createdAt, updatedAt, counts: {elements, symbols,
  figureNodes}, uses: {components, elements, symbolElements}, renamesSeen } }` — the only thing the home reads.
  The card's picture is `Organica.idb` key `fvs-project-thumb:<pid>` (local only: drawn again when the Project is open).
- **Sync conflicts** (`mergePending` in `store.js`, Diego: *the account wins*): a pull while edits wait to go up keeps a
  row edited only here; a row the account changed too is the account's, with one notice.
- **A write the page change outran** (Dec 2, 2026): a write is uploaded 700 ms later, and New project wrote the index and
  changed page at once — the next page's pull replaced the cache with the account's copy and the new Project was gone
  (it opened the last Project instead). Now `goToProject()` awaits `PROJECTS.flushNow(3000)` first, and any store with an
  upload still waiting on `pagehide` names those rows in `localStorage['<key>.unsent']`; the next pull keeps them through
  the same `mergePending` rule (the account still wins a row it changed too; another user's marker is ignored).

**Opening** — `main.js` runs `chooseProject()` before anything else: `?home` → the home; `?project=<id>` → that one; else
the last one on this browser (`organica.fvs.project.last`); else the home. With no Project at all, the work of before
Projects becomes **Project 1** (the old `fvs-elements`, `fvs-symbol-work`, `fvs-figure.__current` and board views are
**copied**, the old keys and rows left in place), else a first empty one. Then `openProject(id)` fills the board stores
and `app.js` (every FVS file, the old `main.js`) is imported — the files that make a board store at their top level find
it ready. Going to another Project is a reload (`goToProject`). A second tab on the same Project shows a notice
(`BroadcastChannel('organica.fvs.project')`).

**Your projects** (`fvs/js/home.js`, `#fvs-projects`) — the Library view's tiles: a New project card, then one card per
Project, newest first (picture, name, *Editing ·* on the open one, *Edited ‹date›*, *n Elements · n Symbols*). Open
(click; ⌘-click = a new tab), Rename, Duplicate (*‹name› copy*), Save as file (**`.fvs`**), Delete (**armed**: three
boards, no undo). Header: search, New project, Open file…. Two ways in: the step bar's **Project button** (the open
Project's name) shows it over the canvas — Escape / Close go back; or it is **the page itself** (`/fvs/?home`,
`body.fvs-home-only`, the app not loaded) when no Project is open, also after deleting the open one.

**The `.fvs` file** — JSON `{ tool: 'fvs-project', version: 1, name, savedAt, boards: {'fvs-elements', 'fvs-symbol-work',
'fvs-figure-work'}, library: { component, element } }`: the boards plus the saved Components (with their underlying
Containers / Masks) and Elements they name, so it opens in another account. **Open file always makes a new Project**
(*‹name› copy* on a taken name); a library entry missing here is added, one whose name is taken by a different entry
comes in as *‹name› (imported)* and the boards are pointed at it.

**The shared library across Projects**
- Delete: `componentUsage` also counts the open Project's other board Symbols and every other Project's `uses`; an
  Element is kept hidden while another Project's Paper tile names it (`elementInLivePaper`). Hidden, not removed.
- Rename: the open Project is repointed at once; `fvs-renames` (`{ '<kind>:<old>': {to, at} }`, chains collapsed) is
  applied to a closed Project when it next opens (`applyRenames`, newer than its `renamesSeen`).

Tests: `scripts/test-fvs-projects.sh` (39 checks: migration, switching, IndexedDB reload, the library across Projects,
the home, the file, armed Delete, Escape), `scripts/test-store-merge.mjs` (the conflict rule),
`scripts/test-store-unsent.mjs` (a write the page change outran, 12 checks). Not checked: Safari /
Firefox IndexedDB.
