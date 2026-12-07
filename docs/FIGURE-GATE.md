# Figure closing gate

The gate that closes a day of work on the FVS Figure graph before it is called done. It has two halves:
an **automated** run, which proves nothing broke, and a **manual** pass in the browser, which checks
what a test cannot judge (does it read right, does it feel right, in both themes). It was first written
for **Oct 9, 2026** (38 commits, `7a358d1` → `8162691`, listed in §3). A later day copies §3 and replaces
the checklist with that day's work.

The gate does not decide anything. A wording or behaviour question it raises goes to the ledger
(`docs/DESIGN-DECISIONS.md` §1), not into a fix made during the gate.

## 1. When

- At the end of a working day that touched `fvs/js/*figure*`, `fvs/js/engine/17-*`, `shared/node-canvas.*` or the
  Figure's icons.
- Before "porta in prod" when the day's Figure commits are still local.
- After a parallel session pushed Figure commits you did not watch.

## 2. Automated half

```bash
scripts/gate-figure.sh 7a358d1
```

`BASE` is the commit the day started from (for Oct 9, `7a358d1`, the Oct 8 session note). The script runs every
check below, keeps going after a failure, and prints one summary (one line per step, and one per job of the parallel
run) plus a log folder. Since Oct 14, 2026 the headless suites run side by side in one `scripts/test-fvs.sh` call — the
UI runner split into its journeys, four variant shards and design — and perf runs alone after them, since it measures
timing: ~6.5 min (was ~13.5 min, one suite after another).

| Step | What it proves |
|---|---|
| `check.py` | Repo integrity: JS syntax, refs, icons registry, templates, css-lint, FVS engine has no UI, node-canvas logic, session log |
| `ds-audit.py --diff BASE` | The whole day adds no raw values (font size, spacing, radius, colour, duration) |
| `test-figure-graph` | The engine: 25 built-ins identical as graphs, the rule chain, the migrations, Variations (Vary, Amount, Changes, Series / Table, Palette / Content keys, pins, edits, nested, the "no visible change" child) |
| `test-figure-eval` | `evalFigure` against the recipes |
| `test-figure-board` light + dark | Every board gesture with real input, clean mouse and with a side button held; Rotate & mirror panel; Use variation; Series + Table |
| `regression` | The 346 FVS cases match the baseline |
| `test-fvs-qa`, `test-fvs-ui` | FVS end-to-end journeys (Element → Component → Symbol), console errors, screenshots |
| `test-rhizome` | The other consumer of `shared/node-canvas.js` (the chord shim, Space pan and cursors changed today) |
| `atlas` | The rule atlas (`design-system/_fvs-rules.html`) still equals the engine's rules |
| `test-fvs-perf` | Save and draw times stay in budget |

**Pass** = every line PASS. A failure is fixed and the whole script run again. Do not start the manual half on a red run.

## 3. Manual half — Oct 9, 2026

Open `/fvs/`, step Figure, on the local server. Do each item in **light**, then toggle the moon and repeat the
items marked ◐ in **dark**. Tick an item only when it does what the line says. Write anything odd in §4 and
keep going.

### 3.1 Board and node bar (`000675b` … `3aaf5b3`, `1aac893` … `2ff5b86`)

- [ ] The four steps sit in the left dock as an icon group. Element, Component, Symbol and Figure icons read as tile → 2×2 → 3×3 → joined truchet. ◐
- [ ] The node bar shows tiles (icon over name, two per row). Figure is under **Content**. Variations is under **Rules**. ◐
- [ ] Drag a tile onto the board → a node appears where you drop it. Click a tile → a node appears.
- [ ] Cursors: grab over a card or pill at rest, grabbing while it moves, crosshair over a port, arrow on the empty board.
- [ ] **Space + drag** pans, even right after clicking a dock button. Wheel-button drag pans. Both show grabbing.
- [ ] With the mouse's side button held (or any extra button), click, drag, marquee and wire still work and nothing stays stuck afterwards.

### 3.2 Figure card and the rule chain (`7556602`, `515c8f3`)

- [ ] The Figure card has the round icon cap and its name on one row, the drawing, and one meta line. No breadcrumb. ◐
- [ ] Rule nodes chain: Cell rules → Repeat in grid → Rotate & mirror → Figure. Drop a new rule on a wire that is already in the chain → it slots in, and the order on the board is the order applied.
- [ ] The Figure panel lists the chain in that order.
- [ ] Open an **older saved graph** (from before today) → it draws as it did, with a notice that the rules were chained.
- [ ] Component rule on a Square grid of any size (also odd, e.g. 5×5 with Radial) draws. On a Loom grid it is refused with a reason on the card.
- [ ] Checkerboard: *Start at* A · B and *Flip B* both change the drawing.

### 3.3 Rotate & mirror (`0659329` … `f6aba9a`)

- [ ] With **no Repeat** before it: every Element turns or flips inside its own cell. The Rotation slider moves in 1° steps.
- [ ] Flip and Mirror icon toggles work. Which cells, Rotation per cell + Counted by change the pattern.
- [ ] Random rotation = a 0–180° slider. Its seed button is the refresh icon, like every other seed.
- [ ] **After a Repeat**: only quarter turns. Anything else shows an error on the card.
- [ ] The pill says what is set. ◐

### 3.4 Variations node (`a0f424a`, `274a0b0`, `b94ccfe`, `cd72999`)

- [ ] Figure panel → *Add Variations* → Figure → Variations → n children (default 3), named *variation 1 … n*. ◐
- [ ] Several Variations nodes on one Figure are numbered. Their children are named after their own node.
- [ ] An older saved Figure that had Variations > 1 opens as Figure → Variations → children, with one notice.
- [ ] Variations adjust the rules already in the chain and never add a rule.
- [ ] *Use variation* on a child: the Figure draws that variation, and one undo brings it back. On a child with its own inputs it is refused with a reason.

### 3.5 Variations, first level (`76fa7b9`, `c5a8fe7`)

- [ ] **Vary** rows: one per input with its port colour as a dot. Grid and Palette open to their parameters with the chevron. ◐
- [ ] **N2:** on a Figure with a single Element, *Content* reads **unticked** (nothing to vary). Tick it → its parameters (Rotation, Flip, Style…) all tick and the children change.
- [ ] **N3:** untick *Palette* → its parameters show unticked and disabled.
- [ ] **Changes per variation** 1 · 2 · 3 changes how many captions each child gets.
- [ ] **New seeds only** disables Amount, Changes per variation, Palette and Cell rules.
- [ ] **Amount** 0 → children barely move. 100 → they move a lot. 50 = the drawings from before today (an old pin draws the same).
- [ ] A child's panel lists its **Changes** (dot · parameter · value). Edit a number → the child is pinned and keeps the value after *New variations* (refresh). ◐
- [ ] *Add Variations* on a child → a Variations node that varies around **that** child.

### 3.6 Variations, second level (`5ddd434`, `bc42cc7`, `8162691`)

- [ ] **Mode** Random · Series · Table. Switching back to Random restores your Random settings.
- [ ] **Series**: pick Grid Columns, From 5 To 8 → 4 children captioned *Grid: Columns 5 … 8*, in order. A step equal to the Figure is still shown.
- [ ] Pin a Series child, change the seed → the pin keeps its slot and the other steps are unchanged.
- [ ] **Table**: Across × Down, Values 2–4 → children laid out in rows. The product never passes 12 (4 × 4 not offered).
- [ ] Palette opt-ins: *Lightness*, *Chroma*, *Paper*, *Another palette*, *Colourway* each produce a visible, readable change. The inks keep contrast on the paper. ◐
- [ ] Content opt-ins: *Rotation*, *Flip horizontal / vertical*, *Style*, *Stroke width*, *Scale*, and *Item* (on a Set without fan-out) each produce a visible change.
- [ ] Captions are prefixed with their input, also for Content (*Content: New spread*).
- [ ] *Use variation* on a child that changed the Element itself is refused before anything is written.
- [ ] **N8:** set Vary to almost nothing and Variations to 6 → the children no draw can fill say *No visible change — … tick more under Vary*. A child past the count still says *raise Variations*.

### 3.7 Across the day

- [ ] Export from a Figure (SVG and PNG) and from a variation child: the file matches the card.
- [ ] Save the graph, reload the page, open it: everything above comes back (chain order, Variations settings, pins, edits, Mode).
- [ ] Console (Cmd+Opt+J): no errors after the whole pass.
- [ ] `/design-system/_dark-audit.html` → Run: no new failures.

### 3.8 Oct 13 – 14, 2026 — the Component rule node follows the Component step (`82588b0`, `084a546`, `0931134`)

The Component rules were renamed and extended on the Component step on both days (Uniform, Step turn, Mirror,
Checkerboard *Start at*, Radial *Turn by*, Rhythm). The Figure reads the same engine, so check the node and Compose
show the same words and draw the same result.

- [ ] Add a **Component rule** node: its Rule menu reads Radial · Step turn · Mirror · Checkerboard · Rhythm (no Pinwheel, Kaleidoscope, Oscillator). ◐
- [ ] Checkerboard on the node: **Start at · A · B** (no "Swap A and B" checkbox); B swaps which state takes the top-left cell.
- [ ] Rhythm on the node: the four modes **Beat · Two beats · Wave · Connect** with the Component step's controls (Wave's Period starts at 4; Connect's *Tile seamlessly* on) — each mode redraws the Figure.
- Not on the node (on the Component step only, Oct 14): Radial's *Turn by*. Nothing to tick — say if the Figure should get it.
- [ ] Compose (double-click a Figure) → a region rule Checkerboard: *Start at · A · B* there too.
- [ ] A Figure saved before Oct 13 with the old rule names (Pinwheel / Oscillator) opens and draws as before.
- [ ] Console: no errors after these.

## 3 (Oct 29, 2026). Manual half — Figure ← Symbol

Work of the day: the Figure is made from the Symbol step's Symbols (Diego: *"se ho 3 symbol vedo 3 figure con i symbol
creati"*). Try in both themes, console open:

- [ ] A fresh browser (no Symbol filled): the **Figure** step button is greyed; its tooltip says *Figure — fill a cell on the
  Symbol step first*; a click stays on Symbol with a notice.
- [ ] Fill one cell of Symbol 1: the Figure button opens. Figure: **Symbol 1** (pill, the Symbol's picture, *Edit it on the
  Symbol step*) → **Symbol 1** (Figure card, the Symbol drawn as on the Symbol step).
- [ ] New symbol, fill it; a third, leave it empty → Figure: two Symbol → Figure pairs, none for the empty one.
- [ ] Change cells on Symbol 1, rename Symbol 2 (double-click its name) → back to Figure: the first Figure redrawn, the second renamed.
- [ ] Delete Symbol 2 on the Symbol board → back to Figure: its pair is gone, Symbol 1's stays.
- [ ] Select the Symbol pill → Delete: a notice, it stays. The same for its Figure.
- [ ] The Figure of a Symbol: its panel has Compose, Palette, Add Variations, Keep own colours — no Canvas, Grid, Fit, Clip to cell.
- [ ] Wire a Palette into it: the Components recolour. Add Variations: palette / rule changes only (never the grid or the cells).
- [ ] Compose on it (double-click): region rules work on the Symbol's cells.
- [ ] A graph saved before today (Canvas · Grid · Content → Figure) opens and draws as before; the Symbols' Figures are added beside it.
- [ ] A Symbol whose cells hold a layered (Stack) Element: its Figure draws, no *reading 'geometry'* error (`12a4b99`).
- [ ] Zoom the Figure board onto Symbol 1's Figure only, go to Symbol and back: the view fits so Symbol 2's Figure shows too (`ef098e9`).

Automated half, Oct 29: `scripts/gate-figure.sh eca779f` → AUTOMATED GATE PASSED on `77898ef` (figure graph · eval · board light + dark · regression · QA · fvs ui · Rhizome · atlas · perf).

## 3 (Oct 30 – Nov 2, 2026). Manual half — Figure ↔ Symbol: Variations, selections, a Symbol from a variation

Work of these days (`fbe1737` … `d6e025e`): every Symbol's Figure comes with a Variations; a variation's own Canvas / Grid
reach the Symbol; the Symbol's saved selections live in its Figure (Vary › Selections); a double-click takes a Symbol's
Figure to the Symbol step and makes a variation a new Symbol 1.a at its first edit. Try in both themes, console open:

- [ ] A new Symbol (fill a cell) → Figure: Symbol → Figure → **Variations** with three variations beside it, each a palette change (`fbe1737`).
- [ ] On variation 1 wire a **Canvas** (Print, 100 × 100 mm, bleed 3): the Symbol sits on that page. Wire a **Grid** (6 × 6): the Symbol's cells repeat as a motif on the new grid (`a786878`).
- [ ] The Vary panel of a Symbol's Figure has no Grid or Content row.
- [ ] On the Symbol step save a selection with a rule (Symmetry, Field, Rhythm or an arrangement) → Figure: Vary shows **Selections** (Rule · Random draw); the captions read *Selections: ‹name› · …* in the Selection section's words (*Symmetry · p31m*, *2 × 2 blocks*, *Rhythm · Spiral*) (`f6e6555`, `31816d1`).
- [ ] A variation with its own Grid: a saved selection on a column stays a column on the new grid.
- [ ] Double-click **Symbol 1's Figure** (or its Symbol node, or the panel's first button *Edit on the Symbol step*): the Symbol step, Symbol 1 being edited (`e450059`, `ee1daa0`).
- [ ] Double-click **variation 2**: the Symbol step, a draft *Symbol 1.a* beside Symbol 1, its sheet says *Draft from Symbol 1 · variation 2*. Leave the step without changing anything: the draft is gone, Figure has nothing new.
- [ ] Again, then change one cell: *Symbol 1.a is a Symbol now*; ⌘Z brings the cell back and 1.a stays. Figure: Symbol 1.a → its Figure (with a copy of the mother's rules) → Variations; its Figure draws like variation 2, a turn or flip that variation drew included (`d6e025e`).
- [ ] Variation 2 is pinned and its caption ends *· Opens Symbol 1.a*; a double-click opens 1.a, no new draft.
- [ ] Change Symbol 1: 1.a stays as it was, its line reads *From an earlier Symbol 1 · variation 2*. A variation of 1.a makes *Symbol 1.a.a*.
- [ ] A classic Figure (Canvas · Grid · Content): a double-click still opens Compose.
- [ ] Dark theme: the draft sheet and its *Draft from …* line are readable; at a low board zoom the line is cut with an ellipsis, not overlapping.

Automated half, Nov 2: `scripts/gate-figure.sh 280a732` → AUTOMATED GATE PASSED on `d6e025e` (figure graph · eval · board light + dark · regression · QA · fvs ui · Rhizome · atlas · perf).

## 3 (Nov 17, 2026). Manual half — Compose: a saved Set on the cells

Work of the day (`ec80c45`): while composing, the Library rail has a **Sets** group; a Set on the cells becomes a Fill ›
Arrange region rule of its items. Try in both themes, console open:

- [ ] Make a Set with two or more items (a Set node), open a classic Figure in **Compose**: the rail shows a **Sets** group, one tile per Set with items, its first item as the thumbnail; the group is not there outside Compose.
- [ ] Select some cells, click the Set's tile: the region list gets *Arrange: ‹rule› · ‹Set›, ‹n› items* and the selected cells are filled with the Set's items, arranged.
- [ ] Drag the tile onto one cell with no selection: only that cell gets the rule; onto a cell inside the selection: the whole selection.
- [ ] Change the rule's arrangement (Rows, Checkerboard …): the cells follow; ⌘Z takes the rule back.
- [ ] The Figure's export (SVG / PNG) draws the Set's items as Compose shows them.
- [ ] Dark theme: the Sets group's label and tiles are readable.
- [ ] Words still open as O-84: the tile's verb (*Arrange* or *Place*) and whether the list line names the Set.

Automated half, Nov 17: `scripts/gate-figure.sh 12f0abf` → AUTOMATED GATE PASSED on `ec80c45` (figure graph · eval · board light + dark · regression 619/619 · QA · fvs ui · Rhizome · atlas · perf).

## 3 (Nov 18, 2026). Manual half — the Transparent icon renamed

Work of the day (`0b6f0b4`, a TuneSutra change that reached FVS): the icon `fvs-transparent` is now `transparent`
(shared with the colour picker's new Transparent button). Nothing else in the Figure changed. Both themes, console open:

- [ ] In a Figure the Paper row's **Transparent paper** button shows its checkerboard icon (not blank), and toggling it still clears the paper in the preview and the export.
- [ ] The FVS header's **Transparent paper** button (any step) shows the same icon.
- [ ] Dark theme: both icons are readable.

Automated half, Nov 18: the full `scripts/test-fvs.sh` before the push (49/49 — figure graph · eval · board light + dark · regression 619/619 · QA · Rhizome · atlas · dark audit) and `scripts/gate-figure.sh 08e81e7` (see the test log).

## 3 (Nov 20, 2026). Manual half — a shaded palette through the Figure

Automated half PASSED on `d125f59` (base `079cf0c`): repo checks, design-system diff, the headless suites (UI 149, Figure
board light + dark, graph 25/25, eval 25/25, regression 619/619, QA, Rhizome, atlas), perf. In the Figure tab, with a
TuneSutra palette taken whole in the Palette (one colour with Speckle or Pollen):

- [ ] A Symbol's Figure: the cells draw the shaded colour shaded, as on the Symbol step.
- [ ] A Palette node with **Hue** or **Another palette**: the recoloured cells keep the shading on the colour in the same
  place (colour 1's shadow on the new colour 1).
- [ ] Export › Plates of a figure with a shaded colour: one file per ink, the shadow inks too; every file black on clear,
  nothing left in colour.
- [ ] Light › Each layer on the Element: the figure follows (each layer its own light) after the Symbol is drawn again.

## 3 (Dec 3, 2026). Manual half — Cell fit in Compose

Work of the day that reached the Figure (`5586454`): *Fit in cell* is renamed **Cell fit** — the Compose floatbar's
group and the Compose panel's Arrange *Fit* select (`fgc-arrange-fit`) change only their accessible name; the Symbol
step's own Fit group became a second-layer bar (Symbol step only, not Compose). Nothing else in the Figure changed.
Both themes, console open:

- [ ] Compose a Figure (double-click it): the floatbar's fit group still sits inline (no Cell fit button, no layer), and
  each fit button acts on the selection, or on every cell with nothing selected, as before.
- [ ] A screen reader / the accessibility tree names that group and the panel's Fit select **Cell fit**.
- [ ] Dark theme: the Compose floatbar reads as before.

Automated half, Dec 3: `scripts/gate-figure.sh 262af79` → AUTOMATED GATE PASSED on `a21574b` (repo checks, design-system
diff, UI 149, Figure board light + dark, graph 25/25, eval 25/25, regression 619/619, QA, Rhizome, atlas, perf).

## 3 (Dec 4, 2026). Manual half — the Element step's words, the Steps bar in Compose

Work of Dec 3–4 that reached the Figure (`796967b` … `6dbaeb9`): the empty notes of the Element / Component nodes and of
the Set's *Add* list now say *save an Element / a Component on the Element step first* (no Component step any more);
the Steps bar moved to the top-left corner (`061f4c4`), so Compose clears it at the top. Both themes, console open:

- [ ] On a Figure with nothing saved, add an Element node and a Component node: their empty note says *… on the Element
  step first*; a Set's Add list says the same.
- [ ] Compose a Figure (double-click it): the sheet starts below the Steps pill in the top-left corner, nothing under it.
- [ ] Dark theme: the Steps pill and Compose read as before.

Automated half, Dec 4: `scripts/gate-figure.sh a21574bc` → see the day in the test log.

## 3 (Dec 6, 2026). Manual half — the Paper gradient in a Figure's Palette

Work of Dec 6 that reached the Figure (`26365ce`): the Paper gradient is its own layer (`ground.grad`, O-141…O-146), and
`evalFigure` reads it — a Paper saved with the old *Pattern › Gradient* is converted when drawn (`paperLayers`). Both
themes, console open:

- [ ] A Symbol whose Paper has a Gradient (Linear, then Radial) and no Pattern: its Figure draws the same gradient, no
  stray lines.
- [ ] The same Symbol with a Gradient and a Pattern: the Figure draws the gradient under the pattern's lines.
- [ ] An Element saved before Dec 6 with *Pattern › Gradient*, placed in a Symbol: its Figure shows the gradient as
  before.
- [ ] Export SVG from the Figure: the gradient is in the file; Plates: a stop in the Paper colour is clear.

Automated half, Dec 6: `scripts/gate-figure.sh 7161087` → AUTOMATED GATE PASSED on `3d5ed54`.

## 4. Record

Tick each commit in the **Organica test log** artifact (https://claude.ai/artifact/FsEoGMwKmWeKinrXfUhvyh) as you go. It lists every commit of the day with a "try this" and a link, and its note field is where a failure goes. Then:

When both halves pass, add a line to the day's session note in `CLAUDE.md` (append in place — never rewrite the
note), for example *Figure gate passed, automated + manual, HEAD `8162691`*. Anything odd from §3 is either:

- a **bug** → fixed, then the automated half run again, or
- a **word or behaviour** to decide → a row in `docs/DESIGN-DECISIONS.md` §1, linked from the note.

The open owner questions from Oct 9 are O-59 (Variations varying cell-mode Rotate & mirror), O-60, O-61 and O-62.
The gate tests what was built with the recommended option. It does not answer those questions.
