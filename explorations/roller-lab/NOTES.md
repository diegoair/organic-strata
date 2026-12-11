# Roller Lab — notes

A local exploration (Dec 5, 2026). Diego asked for a tool to design and cut paint rollers for street art,
in the spirit of the "glitch roller" (foam rollers cut into stepped bands; the "skid" when one slides
instead of turning). The goal is A4 print only, plus a simulator, a step-by-step guide and a buying list.
Not linked, `noindex`, not committed.

Open it at `http://localhost:<port>/explorations/roller-lab/` (the `frontend-static` server in `.claude/launch.json`).

## The idea
- The skin unrolls to **L × C**, with C = π·D. C is the repeat on the wall, so every generator is periodic over C.
- The design is drawn **as it prints**. The template is mirrored, because a roller prints like a stamp.
  Edge A (the left of the print) is marked on the template's right. Held for rolling down the wall, the front of
  the roller shows the print turned top to bottom (u kept, v reversed): the wrapped template is right when edge A
  is on your left and its writing reads upside down. Rolling up flips the print.
- Design ↔ template check (Dec 6, 2026): every roller × every source, the template's cut lines rasterised against
  the skin mask — 0 differences inside the sheet. Outline points on the skin's border are anchored (not simplified
  or rounded) so a line that crosses the seam reaches the START line.
- A skin cell has two states: **keep** (prints) and **remove**. (A third, the half-deep **step** that printed only
  when pressed, was removed on Dec 6, 2026 at Diego's request: everywhere — sources, brush, Make step, template, simulator.)
- Cut depth comes from the foam wall, (D − core)/2. Remove leaves 1.5 mm to the core.
- EVA on a pipe: the flat sheet is π·(pipe + t) long, shorter than the outside π·D because foam stretches
  when it bends. The flat template is scaled by (pipe + t)/D around the circumference.

## Files
- `model.js` — the roller catalogue, shops and kit (DATA), the skin mask, the generators (Organica shapes, Seeds and Radial removed Dec 6, 2026, Diego), grow/shrink, checks.
- `print.js` — the A4 layout (orientation, tiling with 10 mm overlap and crosshairs, copies), the depth gauge
  (1:1), the guide text, and a pen drawn by two backends: SVG and a hand-written vector PDF (no library).
- `sim.js` — the strokes (path, slip, pressure, paint load, wobble), the wall textures, fill-the-wall, and the stroke plan SVG.
  `skidTransfer()` is the look of the paint: it is Diego's to shape.
- `app.js` — the UI. The state is saved in `organica.rollerlab.state` (localStorage).

## Reuses
`Organica.traceContours` / `simplifyLoop` (core.js) turn the mask into vector loops. Also used:
`Organica.download` / `downloadText` / `stamp`, `Organica.noise.simplex3` (noise sampled on the cylinder, so the seam is free), and `Organica.icons`.

## Sources for the roller sizes (checked Dec 5, 2026)
- Friess / Rota catalogue: superfine mini foam, Ø 35 outer / 15 core / 6 frame, widths 5 / 11 / 16 cm.
- Decorating Direct: superfine foam, outer Ø 35 mm, 5 / 11 / 16 cm.
- Pintar, Bestt Liebco: 4″ / 6″ high-density foam minis.
- Flints (theatre supplier): budget 7″ foam rollers "can be cut into and torn away to add texture".

The 18 cm, 25 cm and brayer diameters are typical values, marked "(typical)". Measure before printing.

## Open / next
- Not checked: a real print measured with a ruler, a real roller cut from the PDF, Safari / Firefox PDF output.
- Dark theme: the chrome uses tokens; the page has no theme toggle (explorations are not opted in).
- Ideas: two-roller registration (Invert gives the complement), two diameters for moiré, a helix
  (twist) pass, stencil + roller, a "rubber bands" quick mode with no cutting, laser-cut EVA (DXF export).
- The skid model is a first guess: Diego's real tests should tune `skidTransfer()`.

## Dec 9, 2026 — smooth outlines, richer lines
- Outlines: the skin keeps each cell's foam coverage (`skin.f`, 0..255; edge cells sampled 4 × 4 in `generate`), and
  `outlines` draws the 0.5 line through it (marching squares, a light [1 2 1] pass) instead of tracing cell edges.
  Brushed / image cells, which have no coverage, fall back to a 7-tap blur. The coverage is saved (`cover`).
- Stripes and Zigzag share seven new controls: Sharpness (0 round · 50 zigzag · 100 square, replaces Zigzag's Shape;
  old saves are carried over), Second wave, Dash / Break, Swell, Width ramp, Amplitude ramp, Variation, Hollow.
  Every repeat along a vertical line is rounded to a whole number per turn (seam closes).
- A line is a round brush dragged along its centre line: the width test is the true distance to the centre line
  (a 0.5 mm scan within the widest half width, then a ternary search), so tight curves fill in round instead of
  folding into spikes, and dash ends are round. Fast paths skip the search far from a line and well inside it.
  Cost on a 110 mm roller: 60-120 ms per pattern (Live is debounced 60 ms).
- Presets (Dec 9, 2026): `PRESETS` in model.js. Level 1, per source (`full`, 'Default' = the defaults): the Preset menu
  at the top of the panel, its Reset goes back to the chosen one. Level 2, per panel section (`sections`, keyed by the
  heading): a menu in each heading changes only that section's controls, its Reset puts them back to the level-1
  preset. Every source has headings now (Glitch: Bands · Arcs, Dots: Grid · Mark, Truchet: Grid · Line, Noise:
  Field · Look, Lettering: Text · Layout, Image: Grid · Tone). A preset or reset applies at once, Live or not.

## Dec 9, 2026 — rings cut to the core (after the daevmomo reels)
- The test print (5 bands 11 mm, gaps 11 mm, cut 8.5 mm) came out with widened lines, closing gaps and a grey halo:
  pressed, the soft foam spread into the gaps and the 1.5 mm floor left at the bottom of each cut touched the paper.
- The two reference reels (daevmomo, wavy two-colour roller and the five-ring roller) use the same mini foam roller,
  but with the foam taken off **down to the core** between a few narrow rings, gaps 2–3 × the ring, thick paint
  spread on a board, a light hand.
- Template: **Cut to the core** (on by default; `tpl.core`, `RL.depths(r, core)`); off = the old 1.5 mm floor.
- Design checks: **Straight rings** (`RL.ringsOf`: every row around the same) — cut by spinning the roller against a
  still blade, the template's cut order and the guide switch to that method and list the ring positions from end A;
  a **gap warning** (`gapCheck`) when gaps are narrower than 1.5 × the band beside them in over 20 % of the rows.
- Not checked: a real spin cut; whether 1.5 × is the right threshold for this foam.
- **Wave edges** (same day, Diego: "the waves don't look right"): the round-brush test made a wave whose curve is
  tighter than the line is wide (Width 15, Amplitude 4, Period 27.5) into round bulges outside and V notches inside,
  15.5–19 mm across. New **Edges** select in Wave: *parallel* (default; both edges the same wave, Width across the
  roller, exactly as a blade following the wave cuts a ring) · *round* (the round brush, kept for square waves:
  the Square steps presets set it; the other wave presets set parallel back).
- **Zigzag checked** (same day): flanks straight, corners sharp, the seam closes, Width constant across the roller
  (default 11 mm). Square to itself a flank is thinner: Width / √(1 + slope²) (default 8.3 mm; Width 4 with
  Amplitude 8: 2.6 mm, foam tears). New Design readout **Thinnest line** (`RL.lineThinnest`) and a warning under
  3 mm. Presets thickened so none is under 3 mm on its own (Outline waves and Hollow 3 mm, Hand drawn 10, Brush
  strokes 12, Thin to thick 8 round with ramp 50, Many thin 4 mm, Swelling 45 %); combined presets still can be.
- **Stencil template** (same day; Diego's paper stencils kept tearing apart): Template › **Stencil**. The printing
  shapes are grey (cut them out flat on a mat), a 12 mm paper strip beyond each roller end (dashed = the ends), and
  `RL.stencilSkin` adds 2.5 mm bridges every 40 mm until the paper is **one piece** (checked: zigzag, rings, waves,
  dots, glitch, truchet all one piece). No glue tab. Colour through with a nearly dry sponge or a light spray, fill
  the bridge gaps, peel, cut along the colour. Not yet tried on real paper.
