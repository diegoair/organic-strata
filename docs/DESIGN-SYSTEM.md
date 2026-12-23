# Organica — Design System

> Studio Rann · Organica · Typography, tokens, and the Figma mapping
> Last updated: December 23, 2026 (DOCUMENT, the hub and the tools menu) — *Tool groups*: the hub's cards stand under the menu's groups, with stills; *Header — site links and the tools menu* replaces the compact site menu; tool groups table rewritten from `shared/tools.js`; no token changed. Before: December 10, 2026 (DOCUMENT, O-129 a/c) — the `--section-*` tints the same in both themes (dark values removed), a filled section `.nc-frame--filled` a light island in a dark scope like `.org-stage` (White stays white), FVS's corner handles `--ink` on `--paper` — under *Colour* (the `--section-*` bullet); `/design-system/#node-sections` self-check; no token added. Earlier entries: **Revision history** at the end of this file.
>
> **Source of truth: `shared/tokens.css`** — what the browser runs.
> `shared/tokens.json` is its mirror for Figma (ledger §2, O-2, Oct 13, 2026);
> this document explains it; Figma variables and text styles are named to match.
> A value changes **in the CSS first**, then in the JSON, then in Figma.
> `python3 scripts/ds-audit.py` keeps the mirror in line.

---

## Principles (Diego, Oct 8, 2026 — suite-wide)

Organica is **playful, colourful, animated, interactive, easy to use and enjoyable**. Applied as:

- **Colour carries meaning** — a colour says what something is (a port type, a node's ink, the tool's accent), never decoration alone and never the only cue (a label or a shape says it too).
- **Motion answers a gesture** — hover, pick up, add, connect get a short reply on the `--dur-*` / `--ease-*` tokens; nothing moves on its own, nothing moves during pan / zoom.
- **Performance beats ornament** — no blurred shadows (only the floatbar keeps one); animate `transform` / `opacity` or the individual `translate` / `rotate` / `scale`, never layout.
- **Easy for everyone** — both themes always (§5b); reduced motion turns the motion off; one concept, one word (`docs/UI-COPY.md`).

Live: `/design-system/#principles`.

---

## 1. One typeface

**Wix Madefor Display**, everywhere, via `--font`. Nothing else. (Since Sep 29, 2026 —
until then the typeface was **Manrope**; the rest of this document still names Manrope's
styles where it records history.)

Wix Madefor Display is a **variable font** with a single weight axis running **400–800**, so
the whole range costs one file. Self-hosted, loaded once from `tokens.css`:

```css
@font-face {
  font-family: 'Wix Madefor Display';
  src: url('/shared/vendor/wix-madefor-display-variable.ttf') format('truetype-variations');
  font-weight: 400 800;
}
:root { --font: 'Wix Madefor Display', 'Manrope', ui-sans-serif, system-ui, sans-serif; }
```

There is **no 300**: `--w-light` (panel labels, sub-labels, values) renders as 400. Manrope
stays vendored — it is the fallback in `--font`, and the text seeds read its file for glyph
outlines (opentype.js).

### What this replaced

Organica had accumulated four typefaces under four different variable names:

| Was | Where | Problem |
|---|---|---|
| Syne + Syne Mono | hub | a third and fourth family for one page |
| DM Sans + DM Mono | Strata, Living Path | loaded properly, but two more families |
| Georgia (serif) | Genesis pages | a fifth voice, unrelated to the rest |
| `ui-monospace` | Genesis pages | system-dependent — different on every OS |
| `'DM Mono'` **declared but never loaded** | Spore, Pollen, Halide, Komorebi, Genesis Library, Genesis Creator | six pages silently rendered system monospace; the design was never what the CSS claimed |

Four names described the same idea — `--font`, `--sans`, `--mono`, `--display`.
With one family the distinction is meaningless, so **`--font` is now the only
name**. The other three still resolve (as aliases at the bottom of the tokens
file) so old rules keep working, but new code uses `--font`.

---

## 2. Type scale

A **1.2 ratio (minor third)** anchored at **11px** — the size the tool panels
were already built around. Steps are rounded to whole pixels so text lands on
the pixel grid in a dense UI.

| Token | Size | Used for |
|---|---|---|
| `--fs-micro` | 9px | sub-labels, labels, values — **the panel floor** |
| `--fs-small` | 10px | section titles, controls |
| `--fs-base` | 11px | header and body text outside the panel |
| `--fs-medium` | 12px | header context title |
| `--fs-large` | 14px | headings inside a tool |
| `--fs-xl` | 17px | tool title |
| `--fs-2xl` | 20px | editorial H3 |
| `--fs-3xl` | 24px | editorial H2 (max) |
| `--fs-4xl` | 32px | editorial H1 (max) |
| `--fs-5xl` | 44px | reserved step |
| `--fs-6xl` | 64px | display (max) |
| `--fs-display` | fluid | hub wordmark only |

`--fs-display` is `clamp(1.5rem, 9vw, 13rem)` — it scales with the viewport and
exists only on the hub. Everything else is fixed, because a tool panel that
reflows with the window is harder to use, not easier.

**Nothing goes below 9px.** Spore and Pollen had 6px index numerals and 8px
captions; at panel density they stop being readable.

### Weights

Space Grotesk's axis is 300–700; the system uses 400–700. Organica defines four stops.

**The number is canonical, not the token name.** Figma's weight picker shows the
font's own style names, so a token called "medium" holding 400 would read as
*Regular* in Figma and the two would silently disagree.

| Token | Value | Used for |
|---|---|---|
| `--w-regular` | 400 | body, panel section titles and controls |
| `--w-medium` | 500 | emphasis, primary action, H4/H5 |
| `--w-semibold` | 600 | H2/H3, `<strong>` |
| `--w-bold` | 700 | H1, display, overline, wordmark |

### Letter spacing

**Panel type carries no tracking at all.** Tracking exists only for the
uppercase micro-labels that survive in the header (the tool logo, button
labels) — the rule being that the smaller and more uppercase the text, the more
tracking it needs to stay legible. Sentence-case text never needs it.

| Token | Value | Figma | Used for |
|---|---|---|---|
| `--ls-display` | −0.03em | −3% | display — big type needs negative |
| `--ls-tight` | −0.02em | −2% | H1, H2 |
| `--ls-snug` | −0.01em | −1% | H3 |
| `--ls-normal` | 0 | 0% | **everything in the panel** |
| `--ls-wide` | 0.05em | 5% | hex fields |
| `--ls-wider` | 0.08em | 8% | header button labels |
| `--ls-widest` | 0.15em | 15% | the tool logo |

CSS em maps **1:1** to Figma percent — `0.08em` = `8%`. Don't type `0.08`.

### Line height

Unitless, so it scales with the element's own size.

| Token | Value | Used for |
|---|---|---|
| `--lh-none` | 1 | single-line specimens (the display role, `--t-display-lh`, is `--lh-tight` since Oct 8, 2026 — the hub manifesto runs over lines) |
| `--lh-tight` | 1.15 | H1 |
| `--lh-heading` | 1.25 | H2–H6 |
| `--lh-snug` | 1.45 | multi-line labels in panels |
| `--lh-normal` | 1.7 | body copy, docs, help text |

---

## 3. Text styles — the roles

Components reference a **role**, never a raw size or weight. These are the
composed styles, and they map one-for-one to Figma text styles.

| Role | Size | Weight | Manrope | Tracking | Colour | Example |
|---|---|---|---|---|---|---|
| `panel/section` | 10 | 400 | Regular | 0 | `--ink` | Presets, Dither, Canopy |
| `panel/control` | 10 | 400 | Regular | 0 | `--accent` | segmented buttons, selects |
| `panel/sub-label` | 9 | 300 | Light | 0 | `--mid` | Algorithm, Resolution |
| `panel/label` | 9 | 300 | Light | 0 | `--accent` | Grid width, Gamma |
| `panel/value` | 9 | 300 | Light | 0 | `--mid` | 120, 1.5 · tabular |

Outside the panel:

| Role | Size | Weight | Manrope | Tracking | Colour | Example |
|---|---|---|---|---|---|---|
| `header/logo` | 10 | 700 | Bold | 15% | `--mid` | ORGANICA / HALIDE |
| `header/title` | 12 | 500 | Medium | 0 | `--ink` | Sketch → SVG |
| `header/action` | 10 | 500 | Medium | 8% | `--ink` | EXPORT, FIGMA |
| `display/wordmark` | 96\* | 800 | ExtraBold | −3% | — | ORGANICA |

### Editorial roles

For pages that read (hub, docs, legal, sign-in) — never the tool panel. Tokens are
`--t-<role>-size|weight|lh|ls`. Display, H1 and H2 are fluid (`clamp`); everything
else is fixed.

| Role | Size | Weight | LH | Tracking | Use |
|---|---|---|---|---|---|
| `display` | 64 (fluid) | 700 | 1 | −3% | hub hero only |
| `heading/h1` | 32 (fluid) | 700 | 1.15 | −2% | page title |
| `heading/h2` | 24 (fluid) | 600 | 1.25 | −2% | section |
| `heading/h3` | 20 | 600 | 1.25 | −1% | subsection |
| `heading/h4` | 17 | 500 | 1.25 | 0 | tool / card title |
| `heading/h5` | 14 | 500 | 1.25 | 0 | group title |
| `heading/h6` | 11, UPPERCASE | 700 | 1.25 | 8% | overline / eyebrow |
| `body/lg` | 14 | 400 | 1.7 | 0 | lead paragraph |
| `body/md` | 12 | 400 | 1.7 | 0 | docs, legal |
| `body/sm` | 11 | 400 | 1.45 | 0 | outside-the-panel text |
| `caption` | 10 | 400 | 1.45 | 0 | hints, help |

Code and mono use the same `--font` with tabular figures (no second typeface).
Links are underlined `--ink`; `<strong>` is 600.

### Two styles, and colour does the rest

**The panel runs on exactly two type styles: 10/400 and 9/400** (no Light — thin 9px strokes in grey are the wrong trade for legibility; `--w-light` was removed).

`panel/section` and `panel/control` are typographically identical — a section
title is told from a button only by being `--ink` (near-black) rather than
`--accent`, and by sitting on its own line. Likewise `sub-label`, `label` and
`value` share one style and differ only in colour and alignment.

This is the Figma Design-panel model taken to its conclusion: **contrast does
the work, not bulk.** It is also the system's most fragile point — if a future
role needs distinguishing, reach for colour or position first, and add a type
style only if neither works.

`--fs-micro` (9px) is the floor. Three of the five panel roles now sit on it,
in Light. That is deliberate density, but it means there is no headroom left
below: anything that needs to recede further has to do it with colour.

### In CSS

Components reference the role tokens, never a raw value:

```css
--t-section-size  / --t-section-weight
--t-control-size  / --t-control-weight
--t-sublabel-size / --t-sublabel-weight
--t-label-size    / --t-label-weight
--t-value-size    / --t-value-weight
```

---

## 3b. Porting to Figma

Create the roles above as **text styles**, named exactly as in the tables
(`panel/section`, `header/logo`, …) so a Figma layer and a CSS rule can be
traced to each other by name.

Font: **Manrope** from Google Fonts. Pick the style by its Manrope name
(Light / Regular / Medium / Bold / ExtraBold) — that is what Figma's picker
shows, and it is why the tokens record the font's own names rather than
inventing their own.

Every role in `shared/tokens.json` carries a `$figma` block with the
values already converted, so they can be copied across without arithmetic.

Two conversions that catch people out:

- **Tracking** — Figma is a percentage, CSS is em. They map 1:1: `0.08em` = `8%`.
  Don't type `0.08` into Figma.
- **Line height** — enter as a **percentage**, not pixels, so the style survives
  a size change.

\* The web wordmark is fluid (`clamp(1.5rem, 9vw, 13rem)`); 96 is a sensible
fixed stand-in for a Figma frame. Adjust per artboard — the *ratios* matter
(0.88 line height, −3% tracking), not the absolute size.

---

## 4. Spacing & radius

A **4px base grid**. The panel layout was already built on these values; they
are written down now so the next tool doesn't invent its own.

| Token | Value | | Token | Value |
|---|---|---|---|---|
| `--space-1` | 4px | | `--radius-sm` | 2px |
| `--space-2` | 6px | | `--radius-md` | 4px |
| `--space-3` | 8px | | `--radius-lg` | 8px |
| `--space-4` | 10px | | | |
| `--space-5` | 14px | | | |
| `--space-6` | 16px | | | |
| `--space-7` | 24px | | | |
| `--space-8` | 32px | | | |
| `--space-9` | 48px | | | |

Organica's surfaces are flat and near-square — **radius is a whisper, not a
feature**. `--radius-lg` (8px) is already the loudest the system gets.

`--space-9` (48px) was added on Nov 19, 2026 (Diego, ledger §2) — one step above 32 for geometry the old top
step could not hold: swatch strips and large sample blocks (first consumer: `explorations/tunesutra-hue-tone/`,
strips at 48 and a key block at `2.5 × --space-9`). A grid gap smaller than `--space-1` is not a step: use
`--space-1` (the same lab's 2px gap, decided the same day).

**Spacing utility classes** (`shared/tokens.css`): `.mt-1`…`.mt-9` /
`.mb-1`…`.mb-9` (`margin-top`/`margin-bottom: var(--space-N)`), `.u-flex1`
(`flex: 1 1 auto`), `.u-hidden` (`display: none`). All carry `!important` —
a utility only does its job if it always wins the cascade; a component's own
compound selector (`.row .val`) already outranks a single class without it.
**Show and hide with the `hidden` attribute** (since Oct 25, 2026 — the inline `style="display:none"` sweep, every
tool): `[hidden] { display: none !important; }` in `shared/tokens.css` makes it win over any component's own display
(a flex `.ctrl-row`, a grid), so markup starts hidden with `hidden` and JS toggles `el.hidden = !show`. A value other
than none (`'flex'`, `'block'`) goes through `Organica.display(el, v)` (`shared/core.js` — sets `hidden`, and the
display when showing); never `el.style.display`. `.u-hidden` stays for an element hidden once and never shown again.

**Two tokens outside the spacing/radius scale:**

| Token | Value | Role |
|---|---|---|
| `--accent-warm` | `#c2551b` | The one accent (slider fills were retired Sep 29, 2026 — the Slosh slider is ink on `--track-bg`) — deliberately *not* `--tool` (which is blue for Halide/Spore), so a control reads as "you're dragging this" identically regardless of which tool it's in. Computed for contrast: 3.79:1 on `--panel`, 4.08:1 on `--paper`. |
| `--active` | `#1e8a4f` (dark `#3dbb6f`) | **An active state that waits on the user** (Oct 15, 2026 — Diego: *un token verde nuovo per gli stati attivi*): the floatbar's out-of-date dot (`.is-stale`). Non-text: light 4.37:1 on `--paper`, 3.94:1 on `--panel`; dark 7.6:1 / 6.9:1. Not the node board's `--port-content` green (ports only). |
| `--guide` | `#3399ff` (the same in dark) | **The guide blue on the work sheet** (Nov 25, 2026 — ledger O-110 a): FVS's selection marquee (its 12 % fill as `color-mix`) and slider track (`--track-accent`), Loom's grid guides (`--guide-blue` points at it; the HTML/SVG exports read it). Always drawn on the light sheet, so dark repeats the value. 2.94:1 on white — decoration and a passing state, never a boundary or text. Canvas drawing in `shared/motion.js` / FVS's grid outline still types the hex. |
| `--track-bg` | `color-mix(in srgb, var(--ink) 10%, var(--panel))` | The slider track's empty-portion housing — derived per-tool automatically, never a hardcoded hex. |
| `--control-bg` | `color-mix(in srgb, var(--ink) 5%, var(--paper))` | **The control surface** (Oct 1, 2026). A role token, not a grey step: the ground of an editable control — fields (`.org-field` and aliases), selects, thumbnail pickers and their menus, the slider well, the switch/checkbox off track (the unchecked checkbox adds an inset 1px `--border-strong` ring, O-167, Dec 11, 2026: `--control-bg` alone is 1.11:1 on `--paper`, 1.00:1 on `--panel`; the switch needs none, its droplet wears that ring), the sign-in card's inputs. Lighter than `--panel`, so a control reads as a recess-free light chip on the panel; derived, so it follows each tool's ink/paper and both themes. |
| `--gray-0` … `--gray-900` | `--gray-0` = `--paper`; step N = `color-mix(in srgb, var(--ink) N/10, var(--paper))` (100 = 10% … 900 = 90%) | **The grey scale — the scale of black** (added Sep 29, 2026, at Diego's request). Ten steps, derived from each tool's own `--ink`/`--paper` so they follow warm-black tools. For "a grey" that isn't a surface role; the role tokens (`--panel`, `--track-bg`, `--border`, `--mid`) keep their names. The design-system page's own background is `--gray-100`. |
| `--canvas-bg` | `var(--paper)` (#ffffff) | The canvas **area** every tool's stage sits on (`#canvas-wrap` / `.org-canvas-wrap` in `shell.css`, plus Flexible Visual System, Rhizome, Genesis, Apostate, Mycel, TuneSutra's own stage areas). Replaced the grey `--panel` area on Sep 29, 2026. |
| `--canvas-dot` | `#a8dff0` | Light cyan blue of the canvas dot grid. |
| `--stage-shadow` | `0 4px 40px rgba(0,0,0,.18)` | The one shadow of the **stage** — the sheet you draw on, class `.org-stage` in `shell.css`. **Not in FVS**: there the sheet pile (`--sheet-pile`, below) stands in for it, with no blur (Oct 8 and Oct 10, 2026). Its element `id` differs per tool (`#board`, `#preview`, `#gl-canvas`, `#view-canvas`, `#stage`…) because each tool's script finds it by id; the *style* is the class/token, never the id. Used by all 22 tools that have a sheet (Rhizome is an infinite node canvas, no sheet). |
| `--pane-shadow` | `0 8px 28px rgba(0,0,0,.16), 0 2px 6px rgba(0,0,0,.08)` | **A pane above the board** (Nov 25, 2026 — ledger O-110 c): `.org-floatbar` and FVS's `.fvs-flyout`, after the pane's own lit top edge (`inset 0 1px 0 …`). Black rgba, the same in both themes. A popover keeps its own lighter shadow (`.fvs-ink-pop` uses it). |
| `--canvas-paper` | `#fbf9f3` (dark `#1c1a15`) | **A board that is paper** (Diego, Oct 10, 2026). FVS sets `:root { --canvas-bg: var(--canvas-paper); }` so its sheets read off a warm ground instead of screen white. `--mid` on it 5.73:1 light / 6.39:1 dark; the dot grid 1.38:1 / 1.84:1 (decorative, was 1.45 / 1.99). Other tools keep `--canvas-bg` = `--paper`. |
| `--sheet-line` · `--sheet-page` · `--sheet-line-w` · `--sheet-gap` | `#6b665c` (dark `#8f897d`) · `#adadad` (dark `#54514b`) · `1.5px` · `1px` | **The sheet pile** (Diego, Oct 10, 2026): a drawing on paper. `--sheet-line` = every layer's outline, a gentle line: 5.4:1 on the light board, 5.0:1 on the dark one (Diego, Oct 10 — it was black, #111111). `--sheet-page` = the grey of the loose sheet and of the page under it (dark `#54514b`: 2.3:1 from its line, 7.9:1 from the white sheet). `--sheet-gap` = 1px of board between two layers. |
| `--sheet-pile` · `--sheet-pile-depth` | solid `box-shadow`s, no blur: a ring of the board (`--canvas-bg`) round the sheet, the grey sheet + outline at `(−--space-1, --space-1 + gap)`, a ring round it, the grey page + outline at `(0, --space-2 + 3 gaps)` · depth `9px` | **Replaces `--stage-shadow` in FVS** (with `outline: var(--sheet-line-w) solid var(--sheet-line)` on the sheet). FVS sets `--canvas-bg` on `:root` (the gap rings resolve there) and leaves `--sheet-pile-depth` of room under a sheet with a caption below. Not on cell-shape sheets. |
| `--canvas-grid` | `radial-gradient(circle, var(--canvas-dot) 1px, transparent 1.4px) 0 0 / var(--space-7) var(--space-7)` | The dot grid itself, one 24px pitch everywhere. Use as `background: var(--canvas-grid), var(--canvas-bg);` (grid layer over the colour). The stage/sheet on top keeps its own colour — a tool's Paper is user content. |

---

## 5. Colour — per-tool accents

Colour is *not* centralised in the tokens file, deliberately: each tool owns a
light/dark palette suited to what it renders (Halide is a darkroom, Komorebi is
a forest floor). What **is** systematic is the **accent per tool**, used on the
hub nav and as the tool's identity colour.

**Content colour has one source since Oct 1, 2026: TuneSutra.** The colours a
tool draws *with* (inks, papers, RMX strips) are user data, not chrome, and stay
out of the tokens file — but they are no longer typed per tool. A palette saved
in TuneSutra is available from the *Pick from a palette* button on every colour
control (`Organica.palette.library()`, see `docs/SHARED-COMPONENTS.md` §2 and
`docs/TUNESUTRA.md`). Each tool's own default ink / paper is unchanged for now;
generating the chrome tokens themselves from a palette is planned, not built.

**A colour may carry a gradient and a texture (Oct 3 / Dec 6, 2026).** `Organica.palette.swatch`
attach mode takes opt-in `opts.gradient = { panel, on, onToggle(on), label, title, disabledTitle }`
and `opts.pattern = { panel, on, onToggle(on), label, title }`: a **Gradient** (`gradient`) and a
**Pattern** (`pattern`) icon button (`org-btn org-btn--sm org-btn--icon`, `aria-pressed`) on the
colour row, in that order right after *Pick from a palette*, each moving the tool's own `panel`
under the row and toggling its `hidden`; the returned object gains `setGradient(on)`,
`setPattern(on)` and `setGradientDisabled(off)` (greyed, panel hidden, state kept, title =
`disabledTitle`). The tool draws them itself — the component only owns the toggles and the
placement. Tools that pass neither are unchanged. One consumer: FVS's **Paper** — row *swatch ·
Pick from a palette · Gradient · Pattern · Transparent*, no hex field (O-145; the picker shows and
takes the hex); Paper = colour + gradient + pattern, the gradient under the pattern
(`docs/DESIGN-DECISIONS.md` §2, 2026-12-06; full API `docs/SHARED-COMPONENTS.md` §2).

| Tool | Accent | Reading |
|---|---|---|
| Genesis | `#6a9c2e` | leaf green — organic vitality (was `#c8f060` acid green, darkened for contrast on paper; Creator's own `#5fc9b4` teal retired Aug 27, 2026 — merged into Genesis, see CLAUDE.md) |
| Spore | `#308040` | moss — its own since Nov 25, 2026 (ledger O-110 d; was Halide's `#5a7a96`, before that `#a0c8f0`): the empty hue gap between Rhizome and FVS; ≥3:1 on light and dark `--paper` / `--panel` (4.90 · 4.41 · 3.83 · 3.45) |
| Pollen | `#c8a83a` | pollen ochre (was `#e8c84a`) |
| Living Path | `#b48cf0` | vital violet |
| Sinew | `#b8467a` | sinew rose (Living Path's vector half) |
| Apostate | `#9c2b3a` | heretic crimson |
| Halide | `#5a7a96` | darkroom steel-blue (was `#7a9cb8`) |
| Komorebi | `#8aa054` | dappled forest-green |
| Camo Turing | `#3f8fa0` | teal-blue |
| Warping | `#a9683e` | wood / warm terracotta |
| Loom | `#4a7fc9` | blueprint blue |
| Membrane | `#c15b4a` | warm coral / tissue-red |
| Vortex | `#6d4bd8` | deep indigo |
| Flexible Visual System | `#3fa876` | emerald |
| TuneSutra | `#c93ed6` | vivid orchid / magenta |
| Mycel | `#8a7355` | mushroom taupe |
| Colornet | `#4a5fc7` | cornflower blue-violet |
| Radial | `#6b6f8c` | slate blue-grey |
| Pulsar | `#dd5140` | signal red (Radial's motion tool) |
| Rhizome | `#7a9c5e` | root moss-green |
| Trellis | `#c9587a` | rose |
| Murmur | `#d4762a` | murmuration orange (the stipple exports' animator) |
| Blob Boundary | `#8a8a28` | mustard gold |
| Undertow | `#8a4f7d` | plum — the pull beneath a surface (Warping's animator; hue ~315, unclaimed) |
| Dapple | `#d0905a` | sun-through-leaves amber (Komorebi's animator; lighter than Murmur's `#d4762a`) |
| Mote | `#2f9e8f` | sea-green teal — the Motion band's cool accent (hue ~172, between Flexible Visual System's green and Camo Turing's cyan) |

The palette spans green → yellow → orange → blue → violet → teal. When adding a
tool, pick a hue that isn't already taken and note it here. (Strata's own row
was retired along with the tool — see the removal note in `CLAUDE.md`'s
session log.)

### Tool groups (the menu and the hub)

The mega menu and the hub's cards group tools by what you start from
(`Organica.tools`, `shared/tools.js`); the menu lists only the active ones, the hub all of them,
one heading and card grid per group, each card with a still (`hub/stills/`):

| Group | Tools |
|---|---|
| Form & grid | Organic Visual System, Loom, Trellis |
| From an image | Halide, Spore, Pollen, Mote |
| Patterns | Warping, Camo Turing, Radial, Komorebi |
| Colour | Organic Palette, Colornet |
| Type & vector | Living Path, Apostate, Sinew |
| Motion | Pulsar, Membrane, Vortex, Mycel, Blob Boundary |
| Animate an export | Murmur, Undertow, Dapple |
| Chain them all (the menu's foot) | Rhizome |

> **Test gallery** (`/gallery/`, Oct 1, 2026) is not a tool and not in this menu: a development log of the animation tests we keep (one tile = one real export + one animator preset + a date and a note). Reachable only from the design system (`#test-gallery`); budget in `gallery/budget.json` (16 tiles, 2 MB samples, 300 KB per sample, 40 KB page), enforced by `scripts/check.py`, which also fails if any other page links to it.
>
> **FVS rule atlas** (`/design-system/_fvs-rules.html`, Oct 7, 2026) is not a tool either: a reference of every generative rule in Flexible Visual System (Element → Palette & Paper → Component → Symbol → Figure — controls, ranges, a rules-by-grid-size table, diagrams from FVS's real output), reached from the design system (nav group **Tool references**; entry `#fvs-rules`). A `_` page like the audits — light only, `noindex`, tokens for every chrome value, fixed content colours in its diagrams (O-29) — but scanned by `check-apostrophes.mjs` and `ds-audit.py` (`SCANNED_DEV_PAGES`, O-28). It opens with **relation diagrams**: per step, three views of one link list — Flow (you set → FVS decides → you get), Matrix, Ring — with lettered variables (A you set · B FVS decides · C you get), links typed Fixed · Can be fixed · Shapes, and a worked example embedded in the Flow — Input → Transformation → Output, each step on the example’s path shown with its value and a picture, the generated result large on the right. It is a capture — re-capture a rule and update the page in the commit that changes the rule: `node --experimental-websocket scripts/capture-fvs-atlas.mjs` rewrites its Component data (CELLS, SIZES, GROUPS, LATTICE) from the engine (Oct 13, 2026).

When adding a tool, pick the category it actually belongs to functionally —
not the newest/emptiest one — or propose a new category if none fits.

### `--mid` — the one colour that IS systematic

Every tool's secondary-text colour (labels, values, sub-labels — most of the
panel, per §3) must be **`#696256`**. Not a per-tool choice.

An audit found three different values doing this job — Strata's own
`--muted: #888` (hardcoded, not even the same variable name), Spore's
`--mid: #c8c0b0`, and everyone else's `--mid: #726a5e` — with real contrast
failures, not close calls:

| Was | vs paper | vs panel | |
|---|---|---|---|
| Strata `#888` | 3.17:1 | — | fails AA (4.5:1) |
| Spore `#c8c0b0` | 1.62:1 | — | fails badly — this was rendering section titles, hints and index numerals |
| Everyone else `#726a5e` | 4.77:1 | 4.43:1 | fails AA **on panel background** |

`#696256` clears **5.4:1 on paper, ≥5.0:1 on panel** — real headroom above the
4.5:1 floor, not a value tuned to just barely pass. Computed the same way as
`--border-strong` (§ above): don't eyeball a "looks dark enough" grey.

---

## 5b. Dark mode (Sep 29, 2026)

> **Rule (Diego, Sep 29, 2026): every new component, token and style must work in both themes.** A token lands with a light and a dark value; a component is built from tokens only; it is checked with the header toggle and `/design-system/_dark-audit.html` before it ships.

**Dark flips the chrome, never the work.** Header, panel, floatbar and the canvas area around the sheet go dark; the sheet (`.org-stage`, or anything marked `data-theme="light"`) keeps the light palette and the tool's own Paper. Preview = export: exports are byte-identical in both themes.

- **Tokens** — `shared/tokens.css`, section THEMES: (1) the light literals on `:root`, `[data-theme="light"]` and `[data-theme="dark"] .org-stage`; (2) the dark literals on `:root[data-theme="dark"]` / `[data-theme="dark"]`; (3) the derived tokens (`--track-bg`, `--gray-*`, `--canvas-bg`, `--canvas-grid`) on `:root, [data-theme], .org-stage`, so they re-compute in each scope. `--border-strong` moved here from `header.css`.
- **Dark values** (on `--paper #121210` / `--panel #1d1d1b`, = `--control-bg` since Oct 8, 2026 — was `#1f1e1a`): `--ink #ededed` 16.0:1 (was the warm `#eceae4`, retired Oct 8, 2026) · `--mid #a39c90` 6.9:1 · `--accent #d9d6cf` · `--border #3a362f` (decorative) · `--border-strong #7d725e` 3.97:1 · `--accent-hover #bdb8ae` · `--danger #e0735f` 6.1:1 · `--canvas-dot #2e4a55` · `--stage-shadow` 0.6 · `--accent-warm #d8642a` (non-text: 5.2:1 on `--paper`, 4.6:1 on `--panel`; light's `#c2551b` was 3.7:1 on the dark `--panel` — own dark value since Oct 8, 2026). The design-system self-check fails if a dark text token drops under 4.5:1 or `--border-strong` under 3:1.
- **Switch** — the header's moon/sun button (`shared/header.js`, `.org-theme`), saved in `localStorage['organica.ui.theme']`, applied before first paint by `shared/pattern-init.js`. The switch is a **circular reveal** from the button (the View Transitions technique of Magic UI's AnimatedThemeToggler, ported to vanilla Oct 1, 2026: `document.startViewTransition` + a `clip-path: circle()` animation on `::view-transition-new(root)`, 200ms; the default cross-fade is off in `header.css`). Instant swap where the API is missing or `prefers-reduced-motion` is set. No OS following (Diego's call).
- **Opt-in per page** — `<html data-theme-support>`. Opted in (Oct 1, 2026): every production page — the hub, design system, Genesis and all tools, Rhizome, sign-in, privacy, terms, admin. Only the `explorations/*` and `design-system/_*` dev pages stay light. Work surfaces without `.org-stage` (Mycel/TuneSutra stage, Trellis/Pulsar canvas, Apostate board, Genesis artboard, Rhizome node previews) carry `data-theme="light"`.
- **Canvas / export colours** — never read off `documentElement`; use `Organica.contentColor('--ink')` (core.js), which reads the light content palette.
- **Shared sheets** — no raw hex outside `tokens.css` (css-lint check `shared-hex`).
- **Shadows and scrims are black in both themes** (`rgba(0,0,0,…)`), never `color-mix(var(--ink) …, transparent)` — in dark `--ink` is light, so it glows. Focus rings, by contrast, follow `--ink`.
- **A focus ring on content stands on a `--paper` halo** (Diego, Nov 20, 2026): a control placed on a picture, a colour or a thumbnail adds `box-shadow: 0 0 0 var(--space-2) var(--paper)` under the shared ring, so the ring reads on any colour. Built into `.org-btn--on-content` (header.css) — the shared circle for an icon button on content: 20px (`--slo-h`), `--paper` chip, `--border-strong`, ink on hover and when pressed (pressed keeps a `--paper` rim, so it shows on dark content).
- **Always-dark bands** (the hub's marquee and CTA) carry `data-theme="dark"` and paint `--paper`/`--ink` from the dark palette in both themes, instead of an `--ink` slab that would turn into a light slab in dark.
- **Audit** — `/design-system/_dark-audit.html` (dev page, press Run) loads every page light and dark and lists text under the WCAG floor and light islands left in dark chrome; pages not opted in are forced dark to show readiness.

## 5c. Buttons (Sep 29, 2026)

One component, `.org-btn` in `shared/header.css`: sizes `--sm` (`--slo-h`, 20) · default (`--row-h`, 26) · `--lg` (`--space-8`, 32); variants default outline · `--primary` · `--ghost` · `--danger`; shapes `--icon` · `--block`; pressed = `aria-pressed="true"` / `.on` / `.active`. Display face, `--t-control-size`, sentence case, `--radius-sm`. `--row-h`/`--slo-h` moved from panel.css into tokens.css so every page can size buttons. Legacy names are aliases (`.mini-btn`, `.panel-btn`, `.upload-btn`, `.icon-btn`, `.hud-btn`). The audit (`/design-system/_control-audit.html`) found 78 looks across 1,299 buttons before; the text buttons now resolve to the system's sizes only.

## 5d. Fields (Sep 29, 2026)

One component, `.org-field` in `shared/header.css` ("THE FIELD"), for text/number inputs, selects and textareas — THE BUTTON's measures: display face, `--t-control-size`, `--row-h` tall (`--lg` 32), `--panel` fill, `--border-strong`, `--radius-sm`; hover `--mid`, focus `--ink`. Modifiers `--lg`, `--block`, `--code` (mono). Aliases: `.panel-select`, `.panel-input`, `.color-hex`, `.org-select` (deltas in panel.css). The select-picker trigger has the same border and type but is 32px (`--space-8`), so its thumbnail sits in even `--space-1` air.

**The readout** (`.org-out`, `shared/header.css`; live reference `/design-system/#readout`, Nov 25, 2026, O-72). The small grey figure beside a control that reports a *result*, never a setting and never editable: an export's output size (*2000 × 2000 px*) and a loop's length (*8s*) in the Export popovers of Pollen, Halide, Spore, Warping, Komorebi, Colornet, Mote, Murmur, Radial, Pulsar, Dapple, Undertow and Trellis (22 uses, `ds-audit.py --uses org-out`). Display face, `--fs-small`, `--ls-wide`, `--mid` (6.0:1 light / 6.9:1 dark on `--paper`), tabular digits; an em dash until there is a value. The row's `.org-popover__label` names it — the readout is not its label.

**The thumbnail select picker** (`Organica.selectPicker`, `shared/select-picker.js` + `.presets*` in panel.css; live reference `/design-system/#select-picker`). A dropdown gets thumbnails only when all three hold: (1) the options differ *visibly*, (2) the name doesn't predict the look (any user-named saved preset qualifies), and (3) the image comes from the tool's **own renderer**, never a drawing of it. Size follows what differs:
- **Every thumbnail is a square** — 22px in the trigger, 40px in the menu (Oct 1, 2026; was 26px icons and 3:2 60×40 / 33×22 previews). Aspect icons (`Organica.aspectIcon`) and grids (`Organica.loomGridThumb` — a Loom export or, since Oct 8, 2026, an already-resolved grid; also the node bodies' picture, §5g) keep their true ratio, letterboxed inside the square; rendered previews are drawn square or cropped with `Organica.squareThumb(canvas)`.
- **icon** (default) is a `currentColor` pictogram for structure (shape kinds, aspect ratios, motion diagrams). It follows `--ink`.
- **preview** (`size:'preview'`) is a rendered image for look and texture (dither, stipple, grain, light, palettes). It is content, so it stays light in dark mode.
- **Removable rows** (a user's own preset): the row's delete (`.pi-del`) is **armed** since Oct 21, 2026 — the first click turns it `--danger` with *Delete — click again to confirm*, the second deletes (Organica.armed). `onPick` may return `false`: the tool handled the pick itself (no value set, no change event).
- **`opts.display`** / **`opts.onPick`** (Oct 21, 2026 — FVS's Rule *Custom*): `display()` returns `{ name, icon, aria }` to show in the trigger instead of the selected option (which stays selected underneath), `null` for the option itself; `onPick(key)` runs when the user picks a row — never on a change made in code — before the `change` event. `presetPicker` passes `display` through.
- **`opts.showDisabled`** (Oct 15, 2026 — FVS's Rule): a disabled option stays in the menu as a greyed row (`aria-disabled`, same 0.42 as `.seg-btn:disabled`) that says why, from the option's own `title` (also `aria-description`); without it a disabled option is never a row. A **hidden** option is never a row (as in a native `<select>`), and a disabled `<select>` disables the trigger.
- **Groups and row hints** (Oct 27, 2026 — canvas formats in Loom and FVS): options inside an `<optgroup>` are listed under its label (`.pi-group`); a registry entry's optional **`rowHtml`** (markup — the caller escapes it) replaces the name **in the menu row only** — the trigger keeps `name`. Its one use: the name, then `<span class="pi-hint">` with where the option is used, a second line in `--fs-micro` / `--mid` (`.pi-name .pi-hint`, `shared/panel.css`). The hint is a note, never the name: canvas formats are named by aspect (*Vertical 9:16*), the platform is the hint (*Instagram story and reel*) — Diego, Oct 27, 2026 (ledger §2). `presetPicker` sends its rows' markup through the same field. Live in `/design-system/#select-picker` (asserted: `display: block`, 9px).
- **`opts.signal`** (an `AbortSignal`, Oct 8, 2026 — `244fed3`): a picker mounted on markup that is rebuilt (FVS's Figure panel re-renders its Canvas node on every change) passes one and aborts it before the next mount; the picker's four page listeners (click outside, `organica:dropdown-open`, resize, scroll) go with it. Without it, nothing changes.

Thumbnails are lazy (`thumb:` renders when the menu first opens, one per frame, cached; `invalidate(key)` after a re-save). Image-effect tools all render on the same subject, `Organica.previewImage`. Placeholder options (empty value) are never rows; with nothing to pick, the menu shows the tool's disabled hint option. The Sep 30, 2026 audit applied it to Radial, Pulsar, Warping, Halide, Pollen, Colornet, Komorebi, Mote (moved off its own custom list), TuneSutra, Loom, Flexible Visual System, Trellis, Membrane and Vortex, then Flexible Visual System's built-in recipes (a synthetic entry through the saved-Component renderer), Mycel's saved networks and Blob Boundary's saved presets. Rhizome graphs and the Genesis arc type don't qualify. Audit: `/design-system/_control-audit.html?kind=fields` (347 fields, 24 looks → 317 in one look; the rest documented exceptions).

## 5e. Working with AI — governance (Sep 30, 2026)

The design system is maintained with an AI coding agent as a collaborator; it never holds a decision. **Loop:** audit (the agent measures what every tool really renders — `/design-system/_control-audit.html`, `_dark-audit.html`) → propose (one consolidated component/token set, often with a mock) → **decide (owner)** → build & migrate (tokens only, old classes kept as aliases) → verify (css-lint, the Flexible Visual System regression, the design-system self-check, light + dark in a browser) → document (this file, the live reference, a session note). **Two owner gates:** what gets built, and what ships ("commit in prod"). **Decision rights:** new/changed token, new shared component, exceptions → the owner decides; one-off styles in a tool → not allowed (css-lint, audits); anything new → must work in both themes; release → owner, explicit go. **Rules** live in `CLAUDE.md`, read by the agent at every session start, so every teammate works with the same collaborator and standards. Live version with the governance flow: the design system's "Working with AI" entry; shareable page: https://claude.ai/artifact/2YDV3hau2WR9dZVejTieoh

**The design-system agent (Oct 2, 2026).** The loop above has a dedicated steward: the `design-system` subagent (`.claude/agents/design-system.md`, command `/ds`). It works in four modes — **CONSULT** before anything is built (a build brief: what exists, what to reuse, the gaps that are the owner's to decide), **REVIEW** before a commit that touches UI (verdict PASS / PASS WITH NOTES / BLOCK), **AUDIT** (the state of the system, in numbers), **DOCUMENT** after a decision or a shipped change. It never decides and never edits tool or shared code; it edits documentation only. Its instrument is `scripts/ds-audit.py` (registry drift between `tokens.css`, `tokens.json`, this file and the live reference; a map of raw values per page; `--diff` fails when a change *adds* a raw value where a token exists). Its ledger is `docs/DESIGN-DECISIONS.md`: open questions, decisions, standing exceptions, audit log.

## 5f. Page templates (Oct 2, 2026)

Every production page is one of **three templates** (decision O-6, `docs/DESIGN-DECISIONS.md` §2):

| Template | For | Skeleton sheet | Start from |
|---|---|---|---|
| **Tool** | a canvas and controls: header · floatbar · `#app` (surface + `#panel` on the right) | `shared/shell.css` | `shared/_template.html` |
| **Page** | anything that reads or lists: header + one scrolling column | `shared/page.css` | `privacy/` (reading) · `admin/` (data) |
| **Auth card** | the sign-in card, alone on the page — no header, no footer; since Oct 2, 2026 on an FVS field | `shared/auth-card.css` | `/sign-in/` |

- **Variants, not a fourth template.** *Own surface* — tool chrome without `shell.css` (Apostate, Flexible Visual System, Rhizome, Genesis). *Own layout* — page chrome without the `page.css` column (the hub, the design-system reference). Each is an entry with its reason in `OWN_SURFACE` / `OWN_LAYOUT` in `scripts/templates.py` and a line in `docs/DESIGN-DECISIONS.md` §3.
- **`shared/page.css`** (O-7) — `body.org-page` (the canvas ground — `var(--canvas-grid), var(--canvas-bg)`, like the hub; never `--panel`; `org-page--paper` for flat paper), `.org-page__col` (660, reading) · `--wide` (1040, data) · `--full` (1500, gallery). The widths are the component's own `--page-col-w`, like `--panel-w` and `--auth-card-w` — not steps on a global scale. A page never links `shell.css` (it pins `<body>` to the viewport).
- **The data table** — `.org-table` in `shared/page.css` (Diego, Nov 19, 2026; promoted from Admin's local `table` / `th` / `td` rules when the Hue × tone lab became its second consumer): full width, `--fs-small`, a `--border` line under each row, cell padding `--space-2` `--space-3`, `vertical-align: middle`; `th` in `--mid` at `--w-medium`, no wrap; a number in `td.num` / `th.num` (right-aligned, `--font-display`, tabular figures). A wide table sits in a box with `overflow-x: auto`. Inside `.org-prose` it keeps its own look: `prose.css` styles `.org-prose table:not(.org-table)`. Consumers: `admin/` (4 tables). `/design-system/#data-table`.
- **The card and the footer** — `.org-page__card` (a paper sheet for a page that is one block of text) and `.org-page__foot` (the one footer: “© Organica” + Privacy · Terms · Design System, current link `aria-current="page"`; privacy, terms, the 404, the hub). Tools have no footer. **The error page** is `/404.html`: this template, public, card + footer.
- **A Page on a field** — `body.org-page.org-page--field` + `shared/fvs-field.css` / `shared/fvs-field.js` (`Organica.fvsField.mount(host, opts)` → `{ stop() }`, `.palettes()`, `.MOTIONS`): the Page template standing on a decorative full-screen Flexible Visual System field instead of the dot pattern. A shared component by decision (Oct 2, 2026); its consumers are `/404.html` and `/sign-in/`. **Standalone**: the script needs no other (`ELEMENTS` — the Elements' paths — and `BUILTIN` — the three built-in combinations, resolved — are baked in and kept honest by `node scripts/test-fvs-field.mjs`, run by `scripts/check.py`); the 404 loads it alone, 38 KB of script on the page instead of ~250 KB. `color.js` + `palette.js` (after `core.js`) are needed only to read the live library; `.resolve(entry)` is public. Classes: `.org-fvs-field` (fixed, `inset: 0`, `z-index: -1`, no pointer, `aria-hidden`), `.org-fvs-field__band` (the box the "404" numerals fill; height = the component's own `--fvs-field-band-h`, 42vh), `.org-fvs-field__svg` / `__cell` (written by the script).
  - **Two motions**, both FVS's own: *arrival* (Arc truchet under Checkerboard; cells form blur → contrast → sharp in a scattered order, then one cell at a time takes a quarter turn and re-forms; the numerals are the cells that never finish arriving) and *rules* (Arc; every cell turns in quarter turns as the grid moves Radial → Checkerboard → Pinwheel → Identity; the numerals are the cells that never obey, in the strongest ink). The 404 shows both, alternating per visit, with the next of the three built-in palettes each time (`localStorage['organica.404.visit']`; `?p=a|b` and `?pal=<n>` pin them).
  - **Colour — a palette is content**, fixed in both themes (`palettes()` = the three built-in combinations; with `color.js` + `palette.js` loaded, the live library — TuneSutra's saved palettes + the built-ins, 2–7 colours). Ground = the palette colour that leaves the others the most contrast; the pattern's inks move along their own shade scale (`Organica.color.stepFor`) to ≥ 1.8:1 on the ground; the numerals' ink in the rules motion to ≥ 3:1. Without a palette the cells are `currentColor` (`--border`) and follow the theme.
  - **Header and footer on a field** — both stay, as two bars that frame the pattern on clear ground (`opts.above` / `opts.below`: no cell above the header's bottom or below the footer's top). The **footer is a direct child of `<body>`**, after `</main>`, not inside the column: `height: var(--header-h)`, `padding: 0 var(--space-7)` — the header's counterpart (inside the 660 column it did not line up with the full-width header). The **header carries no pattern switcher and no theme button** (`.org-pattern`, `.org-theme` hidden): the field covers the ground, the palette does not flip; the saved theme still applies to the card and the mega menu. Each bar takes an element-scoped `data-theme` from the palette's ground and `--ink` instead of `--mid` for the logo label and footer text (`--mid` falls to 2.8:1 on a saturated ground); the mega menu, a child of the header, is given the page's theme back.
  - **Reduced motion** = the settled picture, nothing moves. The field pauses while the tab is hidden and rebuilds on resize.
  - **Words and Elements** (Oct 2, later): `opts.text` spells any words in a 3 × 5 cell alphabet (`Organica.fvsField.textMask`); `opts.elements = { cell, mark }` picks the Element of the pattern and of the words (`truchet` · `arc` · `triangle` · `circle` — four baked paths, test-enforced); `opts.hold: false` lets the words' cells arrive and obey like every other; `Organica.fvsField.visit(key)` is the per-browser visit counter. Past 800 cells only a share forms through the filter, the rest fade in (`.org-fvs-field__own`).
  - **The sign-in stands on the same field** (O-13, decided Oct 2, 2026): circles spell WELCOME TO ORGANICA among triangles in the band above the card, `hold: false`, each visit the other motion and the next built-in palette (`localStorage['organica.signin.visit']`). Still the Auth card template: no header, no footer; `fvs-field.css` after `auth-card.css`, `fvs-field.js` right after `core.js` (core's last line reassigns the namespace). `explorations/page-motion/signin.html` is a dev preview of the real page, without Supabase.
- **The shared sheets, in load-bearing order:** `tokens → icons → header → page → prose → auth-card → fvs-field → panel → floatbar → shell → node-canvas → palette → seeds-panel → mobile-gate`. Which of them a page links follows from its template; what each owns is on `/design-system/#file-architecture`.
- **Documented** on `/design-system/` → Templates (`#templates`, `#template-tool`, `#template-page`, `#fvs-field`, `#sign-in`), rendered from `design-system/templates.json`. The page list — and the "Used in" lists of `#shell` and `#panel-shell` — is generated by `python3 scripts/templates.py`, never typed. The contract in prose: `docs/UI-SHELL.md` §1, §2, §6.
- **Enforced** by `python3 scripts/templates.py --check`, run by `scripts/check.py` ("page templates", blocking — O-10): sheet order, `data-theme-support`, `pattern-init.js` in `<head>`, the three tail scripts, the header; for a tool also the mobile gate first in `<body>`, the floatbar as a body child, `#panel` last in `#app`, no Export in the header; for a page `body.org-page` and a column. It lints `shared/_template.html` with the Tool rules and fails when the committed JSON differs from the pages.
- **A new tool or page** regenerates the inventory (`python3 scripts/templates.py`) in the same change, and a new tool's `--tool` goes in §5.
- **A tool's own CSS** lives in its inline `<style>` or in its own sheet `<tool>/<tool>.css`, linked in the same place (O-27, Oct 6, 2026; first: `fvs/fvs.css`). Its `--tool` may be declared in either — `ds-audit.py` and TuneSutra's System view read both.

## 5g. The node board and the left dock (Oct 2026)

The FVS Figure graph (branch `figure-graph`, `docs/FVS.md` §12) brought two shared pieces; Rhizome moved onto the first on Oct 7, 2026 (branch `rhizome-node-canvas`), and the node bar + node search helpers (`nodeBar` / `search` / `portFor`, `.nc-nodebar__*` / `.nc-search*`) were promoted from FVS with it — `docs/SHARED-COMPONENTS.md` §2d.

- **`--port-*` — seven port-type colours, the *node palette*** (Diego, Oct 8, 2026 — used only by the node board; replaced the Riso inks of ledger O-34): `--port-canvas` · `--port-grid` · `--port-palette` · `--port-content` · `--port-rule` · `--port-composition` · `--port-figure` — one per port type: the filled port dot, the wire, and the card's **solid head** (`data-ink`). Source: the cover of *Essential Color Combinations That Just Work* (Em Sans), sampled pixel-exact and used **as is** (Diego: "the colours are not the ones I gave" — the first pass had stepped them to 3:1): canvas black `#131313` (dark theme: the cover's cream `#f1e1c8`, black being invisible there) · grid blue `#037cc1` · palette pink `#fb4673` · content green `#018e64` · rule yellow `#fac400` · composition red `#f73710` · figure orange `#fb8700`. **Standing exception (ledger §3):** yellow (1.6:1), orange (2.5:1) are under the 3:1 non-text floor on white — the port also carries its label and shape, and the dot is filled with a darker edge. Head text: white on black and blue, black on the rest (cream in dark too); the head carries `data-theme="light"` so `--paper` / `--ink` there are fixed white / black. Name on its ink ≥ 4.5:1 except the green, 4.47:1. Mirrored in `shared/tokens.json` → `color.port`. They are chrome colours (they say what kind of data flows), not content.
- **`--section-*` — five section colours, very light** (Diego, Dec 4, 2026, night — ledger §2; the FVS Element board's sections in FigJam's look; they replace the six saturated colours of the same morning, `--section-red/orange/yellow/green/blue/violet`, removed): `--section-lilac` `#efeafb` · `--section-yellow` `#fbf3d6` · `--section-mint` `#e2f4ec` · `--section-blue` `#e5eefb` · `--section-pink` `#fbe8ee`. **The same in both themes** (Diego, Dec 10, 2026, ledger §2 O-129 a — a section is a work surface, like the sheets): no separate dark value — the dark THEMES rule repeats the light ones with a comment, as `--guide` (the Dec 4 dark set `#3d3559` … and the dark White `color-mix(--ink 10%, --paper)` are gone), and a filled section is a **light island** in a dark scope — `[data-theme="dark"] .nc-frame--filled` sits in the light-palette selector list of `shared/tokens.css` beside `.org-stage`, and `.nc-frame--filled` in the derived block — so inside it `--paper` is white, `--ink` black and `--border-strong` the light one. **White**, the default, is `--paper` (no token of its own): white in both themes. `[data-section-colour="white"]` resolves `--paper` where it is declared, so a White swatch **outside** a section (FVS's colour dot and chips) marks itself `data-theme="light"`; what stands on a section but lives in a sibling sheet (FVS: the Views' and the Components area's body and the area's label) is marked `data-theme="light"` + painted `--section-c` while the sections show (`.fvs-on-section`, `fvs/js/18-step-boards.js` `sectionSurface`), so its text is black on the section in dark too; the title pill and the colour dot stand on the board and follow the theme. Each is a filled section's **background**; the text on it stays `--ink` — 16.8 (lilac) … 17.8 (yellow) :1. The frame's edge is `--border-strong` (light): 3.65:1 on `--paper`, 4.76:1 against the dark board (`--canvas-paper`, dark), 3.1 … 3.3:1 against the tints. Selected, `--guide` (O-129 b); FVS's corner handles `--ink` edge on `--paper` (O-129 c), black on white in both themes. Self-checked on `/design-system/#node-sections` (a dark `--section-*` equal to its light one, `--ink` ≥ 4.5:1 on each tint, the edge ≥ 3:1 on white and on the dark board, the dark specimen's White renders `rgb(255, 255, 255)`). Picked by key: `[data-section-colour="<key>"]` sets `--section-c` (`shared/node-canvas.css`; `white` or no attribute = `--paper`); a stored section keeps the **key** (`white` absent), never the hex — FVS maps the morning's keys forward on load (red → pink, orange → yellow, green → mint, violet → lilac, grey → white). Not the `--port-*` node palette (types of data) and not content colour. Mirrored in `shared/tokens.json` → `color.section` (no `dark` extension). Live: `/design-system/#node-sections`.
- **The node board look** (`shared/node-canvas.css`, ledger G3): a card on `--paper`, edge `--border-strong` (≥ 3:1 in both themes — Rhizome’s 1.66:1 edge retired), `--radius-md`; **a solid head** (Diego, Oct 8, 2026 — "C · solid", replacing the same day's 14 % tint): the head is `--node-ink`, its text fixed white (black, blue inks) or black (the rest) via `data-theme="light"` on the head; the node type as a mono overline over the node’s own name in the display face; `--node-ink` = the `--port-*` of the card’s first output (Export: its first input), set as `data-ink` on the card by `mount()`, fallback `--border-strong` — head text ≥ 4.5:1 on six inks, 4.47:1 on the green (self-check floor 4.4:1); port dots **filled** with their ink, edge 65 % ink + `--ink`; **ports and body in one shared row** (Oct 8, 2026 — the card is a grid: head · ports + body · status, the dots on the card’s edges over the body, so a many-input card has no empty band; self-checked on `/design-system/#node-canvas`); port labels **outside the card, raised above the wire** (Oct 8, 2026); **no shadow**, at rest or lifted (Oct 8, 2026 — a blur repainted every drag / zoom frame; only the floatbar keeps a shadow); selected = 2px `--ink` ring, the same for many (dashed means *pending* — the wire being drawn, the marquee); keyboard focus = the shared focus ring; error = `--danger` edge + message; stale = body at half opacity. Wires take their source port’s colour, `--wire-w` 1.5px at every zoom (non-scaling), 1px wider on hover and selected (selected = `--ink`); foundation wires (from Canvas, Grid, Palette) are drawn faint (35%) until their node is selected or hovered. Ports: a 10px dot (`--port-d`) with a `--hit-min` hit area at any zoom + its label. Below 50% zoom a card becomes a chip: ports, port labels, the type overline and status lines hide, the name stays at one size on screen (`.nc-stage--far`). **Motion on gestures only** (Diego, Oct 8, 2026): no hover motion (the hover lift, icon turn, picture grow and chip hop were removed the same day — "annoying"), a lifted card tilts (`scale: 1.02`, `rotate: -1deg`, no shadow), a card added after the first render and the card a wire lands on pop (`.is-pop`, scale 1.04), the receiving dot pops to 1.6, a dot grows to 1.3 on hover and when `.is-compatible`; individual `translate` / `rotate` / `scale` so they compose with the position transform; `--dur-fast` / `--dur-base` / `--dur-slow`, `--ease-standard` / `--ease-overshoot(-soft)`; all off under reduced motion. Behaviour, keys and options: `docs/SHARED-COMPONENTS.md` §2d; live, both themes: `/design-system/#node-canvas`.
- **The pill** (Diego, Oct 8, 2026 — ledger §2 *Node pill*, *Node pill icons + Content pills…*, *Rules and Export are pills*): every node but the Figure and its variations (their fact is the drawn result). A registry type whose `meta` has `pill: true` is drawn by `mount()` as `.nc-node--pill` — the solid head is a round cap holding the type's icon (`meta.icon` → `.nc-node__icon`, `aria-hidden`, the library's own `.ico`: `--icon-lg`, `--icon-stroke`) and beside it **one fact** of what it holds (the body). Icons: Foundation `node-canvas` · `fvs-grid` (never `grid`, the Library rail's) · `palette`; Content `node-element` · `node-component` · `node-set`; Rules `node-cell-rules` · `node-component-rule` · `node-repeat` · `node-composition` · `node-transform`; Output `download` (Export). **The icon is always light** (`--paper` inside the light-scoped head = white; 1.6:1 on yellow, 2.5:1 on orange — ledger §3 node-palette exception) **except on the canvas ink in dark** (the cover's cream, 1.3:1 for white): there it is black, unless inside a light island. The overline and the name stay in the DOM, visually hidden (`clip-path: inset(50%)`) — the accessible name — and the name lives in the panel. Height `--pill-h` (component-local: 1.5 × `--space-8` + 2 × `--space-2`), radius `--pill-h / 2` + 1px (the edge): a real stadium, the pill exception of the radius rule. **One fact per pill:** a body with a picture (`.nc-body__pic`, `__thumb`, `__stack`, `__swatches`) hides its `.nc-body__line`; a body that is only words (Rules, Export) shows the line in the display face and `--ink`. Keeps its body in the chip view; no hover motion. **Dead node:** a node wired to nothing gets `.is-isolated` from `mount()` on every wire redraw — opacity 0.45, `grayscale(1)`, dashed edge (0.8 when selected). Self-checked on `/design-system/#node-canvas` and `#node-bodies`, both themes: radius = half the height, title hidden but present, icon drawn and white (black on the dark canvas ink), line shown / hidden by the rule, the dead node greyed.
- **The capped card** (Diego, Oct 9, 2026 — ledger §2 *capped card*: the Figure "in line with the others"): a node type with `meta.icon` and no `pill` is drawn by `mount()` as `.nc-node--capped` — a full card whose head is the pill's round cap (`.nc-node__icon`: a `--space-8` circle on `--node-ink`, the white icon — 2.5:1 on the Figure's orange, ledger §3 node-palette exception) + the node's name on one row, on the card's own paper: no solid band, a 1px `--border` line under it (resolved in the card's own theme — the head is light-scoped). The overline is visually hidden (the accessible name), as on a pill. FVS: Figure and Variation (`fvs-figure`); the Figure body = the drawing + one meta line (*‹n› cells · ‹k› variations*), Canvas · Grid · Palette in the panel. A card without an icon (Rhizome) keeps the solid head. Specimen + self-check: `/design-system/#node-canvas` (the three Figure cards).
- **Node bodies** (Diego, Oct 8, 2026 — shared, built group by group): `Organica.nodeCanvas.body.line / picture / thumb / stack / swatches` → `.nc-body__line` (caption size, `--mid`), `.nc-body__pic` (48px = 1.5 × `--space-8`, drawn in `currentColor` = the card's `--node-ink`), `.nc-body__thumb` (48px, a saved piece of work in its own colours on `--paper`, `--border` edge, `--radius-md`, `data-theme="light"` — a work surface, light in both themes), `.nc-body__stack` (the first three thumbs fanned −4° / 0° / +4°, each a third over the last), `.nc-body__swatch` (`--space-5`, `--radius-sm`, `--border` edge; the paper chip `.is-paper` `--border-strong`; `.is-clear` = a checker for transparent paper). FVS: Canvas = `Organica.aspectIcon` (dashed = the Figure's own size); Grid = `Organica.loomGridThumb` of the real grid; Palette = paper + inks; Element / Component = `thumb`; Set = `stack`; Cell rules *‹n› rules*, Component rule *‹rule›*, Repeat in grid *‹Lattice› · ‹n› per side*, Composition *‹n› region rules*, Rotate & mirror *Rotation ‹a›° + mirror*, Export *‹n› files* = `line`. Plus `tile(meta, label)` for node-bar items (below). Thumbs and swatches are content, the same in both themes. No hover motion. API: `docs/SHARED-COMPONENTS.md` §2d; live, both themes, self-checked: `/design-system/#node-bodies`.
- **Node-bar items as tiles** (Diego, Oct 9, 2026, after Weavy's node menu — ledger §2; replaced the Oct 8 pills): a node type with `meta.icon` — or `meta.barIcon`, an icon for the bar tile only (FVS no longer uses it — since Oct 9, 2026 the Figure's `meta.icon` serves the tile and the card's cap) — is offered as `.nc-nodebar__item--tile` + `body.tile(meta, label)`: the icon (`.nc-tile__icon`, `--icon-lg`, monochrome `--ink` — no node ink, no cap) over the name (`.nc-tile__label`, display face), on `--paper` with a `--border` edge, `--radius-lg`, min-height 2 × `--space-8`, two per row (a `.nc-nodebar__list` holding tiles becomes a 2-column grid; an icon-less item in it is centred as a tile); the drag ghost copies the class. The colour lives on the board, not in the bar. Items without an icon in a plain list (Rhizome) stay plain `.nc-nodebar__item` buttons. No hint line under the category (drag or click is the gesture); FVS keeps only its Compose hint. The `--port-*` ink mapping stays **attribute-only**: `[data-ink="x"] { --node-ink }` on any element; the dark canvas-ink black-icon exception covers `.nc-node__icon` only. Specimen (two real left docks, both themes, self-checked): `/design-system/#node-canvas`.
- **The left dock** (`.org-dock`, `shared/floatbar.css`, ledger O-30 / O-31): an optional left slot of the Tool template for what you add to the canvas — a vertical floatbar of toggles (`.org-dock__bar`) and one sibling panel (`.org-dock__panel`; opaque like every `.org-floatbar` since Oct 8, 2026 — `--paper`, `--panel` in dark, its soft shadow cached on its own compositor layer by `will-change: transform`, no `backdrop-filter`), one occupant per tool step (FVS: the Library rail; the node bar on the Figure graph). Contract: `docs/UI-SHELL.md` “Left dock”; reference `/design-system/#dock`.
- **A tool-mode group in the bottom bar** (FVS Symbol, Oct 28, 2026, `9820da6`): two `aria-pressed` `.org-floatbar__btn`s in a `.org-floatbar__group` `role="group"` *Tool* — **Select** (`pointer`, V) and **Brush** (`brush`, B) — first in the step's actions, then `.org-floatbar__sep`. One pressed at a time; the key is in the `aria-label` (*Select (V)*) and `aria-keyshortcuts`, no `title`. A mode that holds something shows it inside its button (`.fvs-brush-thumb`, `--icon-xl`, FVS-local — a second tool doing the same is the cue to promote, `docs/CSS-RULES.md` (d)). Ledger §2, 2026-10-28.
- **The top floatbar** (`.org-floatbar--top`, `shared/floatbar.css`, Oct 28, 2026 — ledger O-63): the floatbar mirrored under the header for **navigation** (FVS's four steps, `#fvs-stepbar`, toolbar *Steps*); tooltips and popovers open below it; centred like the bottom bar, or in the stage's left corner with `.org-floatbar--start` (Dec 4, 2026 — FVS's Steps, FigJam's place; the pill kept). A tool then has two floatbars — actions at the bottom, navigation at the top — both children of `<body>`; the left dock stays for what you add. Contract: `docs/UI-SHELL.md` §1 “Top floatbar”; reference `/design-system/#floatbar-top`.
- **`createZoomPan` for a board** (`core.js`): `infinite` (no snap back to 0,0 at minimum zoom), `dblclickReset: false` (double-click belongs to the board), `setView()` (Fit all / Fit selection, restoring a view). Opt-in; every image tool unchanged.
- **FVS step boards** (Oct 11, 2026 — ledger §2; `docs/FVS.md` §13): Element, Component and Symbol each on an infinite board the way Figure is — node-canvas.css's `.nc-stage` / `.nc-board` / `.nc-frame__label` / `.nc-marquee` and `Organica.nodeCanvas.chordShim`, no cards or wires; sheets carry the sheet pile (≥120 px on screen, an outline below). FVS-only CSS `.fvs-board-*` (`fvs/fvs.css`), board sizes component-local (`--fvs-board-*-w`). No new token, no new shared class.

## 5h. The shade editor, palettes in the tools, list reorder (Nov 20–21, 2026)

A colour's **Gradient** and **Shadow** controls, one component for every tool that edits a palette colour's shading (Diego, Nov 20, 2026: a starred or saved palette arrives in a tool *whole* — its shading included — and can be changed there; ledger §2). Live: `/design-system/#shade-editor`, both themes, self-checked.

- **`Organica.shadeEditor.mount(host, opts)`** (`shared/shade-editor.js`) → `{ set({ hex, def, label }), sync(), get(), destroy() }`. Options: `hex`, `ctx` (the `Organica.shading` context — the palette's tints, the paper — or a function returning it), `label` (the colour's name, the sections' hint); **either** a value — `def` (an `Organica.shading` definition, `null` = flat, no shadow) + `onChange(def|null)`, one call per edit (a range commits on release, a stop drag once on release: one Undo step for the host; FVS) — **or** the host's own definition edited in place — `edit: { get, before(key), after }` (ranges live; TuneSutra). Optional: `onShading(mode)` / `shadingShown()` (the host applies the Shading menu itself), `onColourStop(anchor)` (a click on the colour's own stop opens the host's colour), `parts` (Dec 6, 2026, O-143: `['gradient']` shows the Gradient part only — no Effects, no Shadow; default both), `section: false` (the Gradient part as a `.sub-label` *Gradient* inside the host's own section, not a `.panel-section` of its own — the one case where the editor sits **inside** a section; FVS's Paper), `flat: false` (no *Flat* in Type — the host has its own on / off; FVS's Gradient button), `everyColour(def)` + `every: { on(), set(on) }` (Dec 3, 2026 — was a button in a third section: a first `.panel-section` **Effects** (`data-part="effects"`, the colour's name as its hint, then dropped from Gradient and Shadow) holding the switch **Same on every colour** (`.check-row.org-switch` + a `.panel-note` saying it covers Gradient and Shadow), then Gradient, then Shadow; on = this colour's Gradient + Shadow copied to every colour now, each recalculated for its colour (`Organica.shading.followColour`: the colour's stop, hand-picked stops and Halftone / Core by one rule — a scale step stays that step, any other colour keeps its OKLCH offset) — Dec 3, 2026 (the 4-colour test): a stop or ink that is one of the palette's colours (a Wash's stops) stays that colour; a colour added while on takes the shared Effects at once, and while on every edit of any colour is copied to all; off = the shading as it was before on (one Undo step); the host keeps the state, the editor is rebuilt; without `every` (TuneSutra) no Effects section, the hints stay on Gradient and Shadow; what is copied decided Dec 3, 2026, ledger §2 — O-90 d).
- **Built from the panel's own parts** — rung 1, no new look: `.panel-section` + `<h3>` with `.hint`, `.sub-label`, `.seg-ctrl` (Type: Flat · Linear · Radial · Wash), the slider rows (`Organica.enhanceSliders`), `Organica.selectPicker` (Shading, Ink — preview thumbnails from `Organica.shading`), `.color-row` + `.color-swatch` (Halftone, Core inks; `Organica.colorPicker`), `.mini-btn` in `.row-btns`. `Organica.autoLabelPanel` names the rows. The menus' values, labels and hints are TuneSutra's (exported as `SHADING`, `SHADING_HINT`, `INK`, `RANGES`, `FIELD_RANGES`, `MAX_STOPS` = 8).
- **The stop bar** — `.org-stopbar` › `.org-stopbar__rail` › `.org-stopbar__stop` (`shared/shade-editor.css`, promoted from TuneSutra's local `.ts-stopbar` on Nov 20, 2026; the class name and the new sheet are provisional, ledger §1). The track is the gradient (content colour, `--slo-h` tall, `--slo-r`, a `--border-strong` edge); one knob per stop at its position, the dual-range knob's size (`--knob-size`) with a `--hit-min` `::before` ring; the knob's rim is chrome (`--paper` border, `--border-strong` ring + a `rgba(0,0,0,.4)` shadow) so pale and dark stops show in both themes. `.is-active` = 2px `--tool` outline; `.is-clear` = a transparent stop, a `--border` / `--paper` checkerboard; focus = the dual-range knob's ring. A disc is a stadium (`999px`), not a corner radius. Behaviour: drag a stop (it cannot pass its neighbours), click the bar to add one (up to 8), Delete removes one (never the colour's own), click / Enter opens its colour (transparent allowed). Each knob `role="slider"`, named *Stop n*, `aria-valuetext` "‹n›%, ‹hex | transparent›". Under the bar: **Reverse** (the colour keeps its stop) · **Space evenly**.
- **Wash — a Shading category since Nov 21, 2026 (evening)**: no longer a Gradient Type (Flat · Linear · Radial again) — the Shading menu's group **Wash** *Tone · Posterize · Random · Tone + random* (its Colour by as entries; no Colour by select, no Wash over). Chosen, the Gradient shows only its Type (none lit), and Mix (Tone only) · **Angle** · Size · Slope · Ripple · Seed · the **Stops** sit in the Shadow section under the menu — the Angle row and the stop bar move there with a Wash and back without (ledger §2). Before: **the fourth Type** (Nov 21, 2026; model `type: 'field'`, settings `def.field = { size, slope, wave, seed, span }`, defaults `Organica.shading.FIELD_DEFAULT` = 38 · 45 · 10 · 0 · `'shape'`; every visible name confirmed by Diego Nov 21, 2026, ledger O-92 → §2). A value 0..1 at every point — fbm noise + a slope along **Angle** + a slight wave across it, laid out on a 213-unit reference width so a shape of any size shows the same picture — coloured through the stops. Drawn **vector**: the value is cut into bands wherever the colour moves by ΔE 1 (~56–60 bands), each band's outline traced where the field reaches it (`Organica.isoContours`, marching squares with linear crossings, then `Organica.simplifyRing` — `shared/core.js`), the bands stacked dark → bright (mean 1.68/255 from the smooth field, `scripts/test-shading-field.mjs`). Rows after Angle: **Size · Slope · Ripple · Seed** (`FIELD_RANGES`), then **Wash over** *Each shape · All the shapes* — shown only when the context carries a sheet, `ctx.sheet` (a rect in the shape's own units): `Organica.paletteKit.strip({ sheet: () => rect })` (Trellis — each cell is handed the frame in its own units), Radial / Pulsar (`shared/radial.js` — one wash over the sheet, clipped by every Fill cell at once). Without a sheet a wash fills each shape's own box. The bands overprint. **Colour by + Mix** (Nov 21, 2026 — Diego: *i color by … non sono stati portati*): first in the Wash block, a `.panel-select` **Colour by** *Tone · Posterize · Random · Tone + random* and a `.seg-ctrl` **Mix** *sRGB · OKLab* (shown with Tone only) — TuneSutra's Colour mode words and Pollen's RMX math with the stops as the colours, on `def.field.by` / `.space` (defaults `'tone'` · `'oklab'`). Posterize = one band per stop (the nearest), Random = a 2-unit speck grid (of the 213 picture; on the sheet's grid with All the shapes) each speck a random stop, Tone + random = the tone nudged ±0.6 of a stop per speck; these three draw only the stops, so their plates are the stops, solid. **A Wash starts from the Colour mode** (Diego, Nov 21, 2026: *il wash parte dal colour mode*): the first time a colour turns to Wash it takes the palette's Colour by + Mix, and its stops are the mode's colours — Inks: the palette dark → bright; Adaptive: Ink → Paper; Solid: the stops it had — the colour itself kept as a stop (put in by lightness when the list leaves it out). `ctx.wash` from `Organica.palettes.washOf(hexes, mapping)`: TuneSutra's Colour mode, `Organica.paletteKit` (the tool's `o.mapping`, else the palette taken whole, else the defaults). After that the Wash is the colour's own. Wash over now also in **TuneSutra** (the house is the sheet) and **FVS** (All the shapes = one wash over the whole Component frame — `live.washSheet`, each cell's piece drawn back through its inverse transform; in the Element a wash is the shape's own, one across the Element with Light › Whole element). TuneSutra's Colour mode preview is drawn by the same `Organica.shading.fieldValue`. **Plates** (O-92 c, Nov 21, 2026): one plate per stop — each band a round-dot halftone of its share of its two stops (`Organica.plateExport`, 64 levels, one screen angle per plate), never a film per band.
- **Load order.** Scripts: `core.js` → `color.js` → `noise.js` → `shade-marks.js` → `shading.js` → `select-picker.js` → `shade-editor.js`. Sheets: `tokens.css` → `panel.css` (it defines `--slo-h`, `--slo-r`, `--knob-size`) → `shade-editor.css`.
- **Shortcuts.** Since the stop knobs are `role="slider"` spans, `Organica.shortcuts`' typing guard now skips every `[role="slider"]` (so ←/→ and Delete on a stop never reach a tool's shortcut) — provisional, ledger §1.
- **Where it goes — between sections, never inside one** (Nov 21, 2026, REVIEW notes). The editor builds its own `.panel-section`s (Gradient and Shadow), so its host is a bare `<div>` placed **between** two of the panel's sections — right after the section that holds the colour it shades — never inside a `.panel-section` (a section in a section doubles the rule, the padding and the heading level). Spore's host moved out of its Colour section for this.
- **Used in:** TuneSutra (Gradient, Shadow, edit mode), and in value mode: Flexible Visual System and Trellis (the active strip colour — through `Organica.paletteKit.strip`), Spore (the active ink, through the kit), Halide (Ink), Radial (Ink, Fill mode), Sinew and Living Path (Ink), Blob Boundary (Mask), Colornet (the active channel). Every other tool takes a palette's colours without the editor (no filled shapes, or a shader: Pollen, Mote, Camo Turing, Membrane, Vortex, Pulsar, Warping, Komorebi).

### Palettes in the tools — `Organica.paletteKit` (Nov 21, 2026)

One module takes a TuneSutra palette **whole** into any tool and gives it back (`shared/palette-kit.js`; FVS's Nov 20 wiring made generic; ledger §2, 2026-11-21). Load order: `core.js` → `color.js` → (`noise.js` → `shade-marks.js` → `shading.js` → `select-picker.js` → `shade-editor.js`) → `palettes.js` → `palette.js` → `palette-kit.js`.

- **A strip tool** — `Organica.paletteKit.strip(stripHost, editorHost | null, { get, set(patch, why), tool, min, max = 9, paper, order: 'palette' | 'ramp', mapping, shading })` → `{ strip, rebuild(), setActive(i), name(), syncEditor() }`. It builds the `Organica.palette.swatch` chip strip, mounts the shade editor in `editorHost` for the active chip (none → colours only), shows each chip's shading, and adds **Save as palette…** (always a new TuneSutra palette, *‹name› · ‹Tool›*, with the tool's Colour mode when it passes `mapping`). A palette's name fills the strip: its colours (in its own order, or dark → bright with `order: 'ramp'` — a tool with Inks), each colour's shading (or the house Shading for a colour with none), the Colour mode (`mapping`). **A colour changed by hand keeps its shading**, re-coloured onto the new colour (O-91 h). The kit's state lives on the host (`__paletteKit`), so a tool that rebuilds its strip finds it again. Used by: FVS, Trellis, Spore (with the editor); Pollen, Mote, Camo Turing, Membrane, Vortex (colours + Colour mode).
- **A role tool** — `Organica.paletteKit.roles({ slots: [{ key, parts, fallback }], onRoles(map, pal) })` → a handler for every colour row's `Organica.palette.swatch(id, { onPalette })`: a palette's **name** in any row's ▦ fills **every** row by the house role (`parts` from `Organica.palettes.ROLE_PARTS`, in order of preference; `fallback` `'darkest'` · `'lightest'` · an index), each colour used once while another is left; a single colour clicked still sets that row only. `rolesFor(pal, slots)` is the same without the handler (Colornet's Background). The per-tool table: ledger §2, 2026-11-21.
- **On the tool's shapes** — `Organica.shading.overlaySVG(def, hex, d, { transform, fillRule, box, ctx, idPrefix })` (markup to append after the shape) and `overlayCanvas(c, def, hex, path2d, box, ctx, fillRule)`: the colour's plates in the shape's box (`boxOf(d, transform)`, cached), clipped to the shape, over its own flat fill — every plate one ink as a path, so recolouring and plates keep working.
- **Plates** — `Organica.plateExport.inksOf(svg, colors, paper)` (the palette's inks, then every other solid ink the drawing uses: shadow inks, gradient stops) and `plateSVG(svg, inks, i, paper, { knockout })` (plate *i* in black, matched by index; a gradient stop on its own ink's plate at its opacity — O-90 h open). Promoted from FVS.
- **The library** — `Organica.palette.library()` = TuneSutra's **saved, then starred** palettes (`Organica.palettes.list()`); the Riso inks and the three built-in combinations are gone (Diego, Nov 21). A generate strip holds up to **9** colours.

### List reorder — `Organica.reorder` (Nov 21, 2026)

`Organica.reorder(listEl, { item, axis: 'x' | 'y', onMove(from, to), say(i, n) })` → `{ destroy() }` (`shared/reorder.js`, after `core.js`). FVS's layer drag made generic (the third list reorder fired the Oct 3 trigger; ledger §2): a **pointer** drag, not native drag and drop (it does not start from a `<button>` in Safari / Firefox) — press an item, move 4px, drop on another (its first half = before, second = after); **⌥ + arrows** move the focused item, focus follows, a polite live region says *‹n› of ‹m›*. The host moves its data and redraws. Classes (`shared/panel.css`, tokens only): `.org-reorder` + `--x` / `--y` on the list, `.is-dragging` (opacity 0.5), `.drop-before` / `.drop-after` (a 3px inset bar in `--tool` on the side it lands), `.org-reorder__live` (visually hidden). Items are focusable elements carrying their own accessible name. Used in: TuneSutra (Colour mode › Order). To move onto it: FVS layers, Living Path. Live: `/design-system/#reorder`.

## 6. Accessible names

**Every interactive control needs a name a screen reader can announce.** A
July 26, 2026 audit of the six tools that existed at the time found 121 of
~210 form controls with no accessible name at all — a slider sat next to a
`.ctrl-label` reading "Grid width", but nothing tied them together
programmatically, so the control announced as "slider" with no name. The
label was there for sighted users and invisible to everyone else. That is a
WCAG 4.1.2 failure, and it was the same markup pattern (row → label +
control, no `for`/`aria-labelledby`) repeated in every tool. Every tool
shipped since has been verified at 0 unlabeled controls before shipping —
`Organica.autoLabelPanel` below is why that's a one-line check, not a
per-tool audit.

**Fix once, not 121 times:** `Organica.autoLabelPanel(document)` in
`shared/core.js` walks every row (`.ctrl-row`, `.param-row`,
`.color-row`, `.toggle-row`, …), finds the row's label, and wires it to the
row's control(s) via `aria-labelledby` — generating an id on the label if it
doesn't have one. It's idempotent (controls that already have a name are
left alone) and safe to call more than once, so a tool that builds rows
dynamically (a preset list, an effect stack) can call it again after
populating.

Call it once, after the panel's static rows exist and again after any
dynamic population:

```js
Organica.autoLabelPanel(document);
```

**What it does not catch** — fix these by hand where they occur:
- A control with no adjacent row label at all (a lone `<select>` under a
  section title, e.g. a preset picker) → add `aria-label` directly.
- A button whose only content is an icon or a colour swatch → needs its own
  `aria-label` if it isn't the colour-row pattern (which the function does
  handle — a colour row's swatch button, native `<input type=color>` and hex
  field all take the row's `.color-name` label).
- Content injected via `innerHTML` after the initial call → either re-call
  `autoLabelPanel`, or set `aria-label` directly in the template string.

Verified at the time across all six tools then shipped: **0 of ~210 controls
unnamed**, segmented buttons keep their own visible text as their name (the
function skips a button that already has text — `aria-labelledby` would
replace it, not add to it), zero runtime errors. Every tool shipped since
carries its own equivalent 0-unnamed check in its own session notes.

---

## 7. Rules

1. **One family.** If a design needs a second typeface, that is a system-level
   decision — change it here, not in a tool.
2. **Use the tokens — mandatory for every new development, not just typography.**
   A hardcoded `font-size: 13px`, a raw `padding: 9px 14px`, a bare
   `border-radius: 6px`, or a hex colour standing in for `--ink`/`--mid`/
   `--border-strong` is a bug, the same way a hardcoded font-size is. Use the
   matching `--fs-*` / `--space-*` / `--radius-*` / palette token.
3. **Missing a value on the scale? Stop and ask, don't invent one.** If the
   spacing, radius, or size you need doesn't exist on any current step,
   that's a real gap — but the fix is a conversation, not a silent new value
   or a "just this once" raw px/hex. Confirm before adding a token here.
   Two things that look like exceptions but aren't a licence to skip this:
   a tool's own **content** colour (Halide's ink/paper for the dithered
   image, Pollen's point colour) is user data, not chrome — don't tokenise
   it; and a genuine pill/stadium shape (`border-radius` = half the
   element's height, e.g. a toggle switch) isn't a corner radius — forcing
   it onto `--radius-sm/md/lg` flattens the capsule.
4. **`--font` only** in new code. `--sans` / `--mono` / `--display` are legacy
   aliases kept so old rules render; they all resolve to Manrope.
5. **Load order matters.** `tokens.css` must come *before* the tool's
   own `<style>`, so a tool can override a token without `!important`.
   Component sheets that read `panel.css` variables come after it:
   `panel.css` → `palette.css` → `colour-picker.css` → `shade-editor.css`
   (the stop bar reads `--slo-h`, `--slo-r`, `--knob-size`; §5h).
6. **Weights are the four defined stops.** 200, 600 and 800 exist in the font
   but aren't in the system — add them here before using them.
7. **Live reference:** `/design-system/` (linked from the hub) renders every
   token and shared component from the real CSS — not a screenshot. Check
   there before assuming something doesn't exist yet. It now also
   **checks itself** on load: token tables are generated from the CSSOM,
   any `:root` token it fails to document is listed, and a set of component
   contracts is asserted against the live demos. A red banner there means the
   documentation and the stylesheets have drifted apart.
8. **The rules are enforceable, not just written.** `docs/CSS-RULES.md` sets
   them out with the bug each one came from; `scripts/css-lint.py` checks
   them. Run it before committing anything under `shared/`:
   ```bash
   python3 scripts/css-lint.py
   ```
9. **Retired September 6, 2026:** `--sans`, `--mono`, `--display` (the
   typeface aliases — `--font` is the only name now), plus `--fs-display`,
   `--lh-tight` and `--ls-tight`, which had no consumers. New since:
   `--accent-hover`, the fill under an ink-filled button, previously a raw
   `#333` written twice for the same role.

---

*Studio Rann · Organica System v0.1 · August 26, 2026 · rules + lint added September 6, 2026*


---

## Typography rules — numerics, emphasis, measure, accessibility

Typefaces (Sep 29, 2026) — **two families, split by role**:

- **`--font-display` — Space Grotesk**: display, H1–H5, buttons and controls (`button`, `select`, `input`,
  `textarea`, seg/mini/org buttons, header logo, mega menu) and numbers (`.org-num`, every tabular readout), and panel labels, sub-labels, section titles and checkbox labels (the mono is ~20% wider and would not fit the panel).
  No italic, no slashed zero, proportional figures by default.
- **`--font-mono` — IBM Plex Mono**: H6 overline, body lg/md/sm, caption, panel hints/notes, code —
  everything else. Real 400/500/600/700 and a real 400 italic.
- **`--font`** is the inherited default and points at the mono; controls and headings re-point it. Fallbacks:
  Wix Madefor Display → Manrope.

- **Numeric role** — `--t-num-font` (display face) + `--t-num-variant` (tabular-nums) + `--t-num-ls`; apply with `.org-num` to every
  live readout, value, hex field and counter so digits don't jitter.
- **Header roles** — `--t-header-logo-size|weight`, `--t-header-action-size|weight`.
- **Measure** — `--measure` (66ch); `.org-prose` caps running text at it (WCAG 1.4.8 ≤ 80 chars).
- **Reading pages** default to 14px / 1.7 (`body/lg`); `.org-prose--compact` = 12px.
- **Emphasis**: `strong` 600; `em` is the mono's real italic in body text, upright in display text; `font-synthesis: none` on `html`.
- **No Light weight**; 9px is the floor and only for panel labels; running text is never below 11px.
- **Wrapping** — headings `text-wrap: balance`, body `pretty`. **Truncation** — `.org-truncate` (+ a `title`).
- **Uppercase** implies `--ls-wider` or wider, never below `--fs-small`, never for a sentence.
- **Contrast (WCAG 1.4.3, text under 24px needs 4.5:1)** — `--ink` 19.8:1, `--accent` 14.4:1,
  `--mid` 6.0:1 on white (5.0:1 on `--panel`) pass. **`--accent-warm` is a non-text accent** (bars,
  borders, fills, progress): as text it is 4.6:1 on white, 3.8:1 on `--panel`, 2.7:1 on a dark
  overlay. Text that must stand out uses `--ink` (or `--paper` on dark), with the accent beside it.
- Never convey meaning by colour alone (WCAG 1.4.1).

## Icons, motion tokens and behaviours (Oct 2, 2026)

- **Icons** — `shared/icons.js` (registry, `Organica.icons`) + `shared/icons.css` (`.ico`). 16×16 grid, `currentColor`, stroke `--icon-stroke` (1.3) in screen px, sizes `--icon-xs/sm/md/lg/xl`. Never paste an inline chrome `<svg>`; `scripts/check.py` enforces it. **151 drawings** (Dec 6, 2026: `gradient` — a colour fading, dots shrinking across a square: the FVS Paper's Gradient button, O-144; Dec 4: `tidy`; Dec 3, 2026: `fvs-cell-fit` — the FVS *Cell fit* group, a content held by the cell's two open sides, so never one of the Fit modes; Dec 1, 2026 — the FVS Selection as icons, ledger §2: `rotate-left` / `rotate-right` (one step of a turn — not `undo` / `reset`, not `redo` / `refresh`), `scale` (the size of a content — not `fit-view`), `bring-forward` / `send-backward` (the selection filled, in front / behind; Component Edit's and the Symbol's order buttons), `detach` / `attach` (*Detach* / *Back to the grid*: the cell left empty / filled), `fvs-asset-add` (*Save as asset…*), `fvs-span-one / -fit / -all` (Cells › One cell · In proportion · Its grid size); **redrawn suite-wide** after a 14 px legibility pass — no dashes, at least 3 units between lines: `trash` (no inner lines), `mirror` / `mirror-vertical` (the shape and its filled mirror, no dashed axis). The count had lagged: 137 before Dec 1, not 131. Nov 17, 2026: `eyedropper` — *Pick from screen* in the colour picker (EyeDropper API); `save` — keep it in the library, TuneSutra palette / Genesis seed; not `download` = Export, not `bookmark` = a selection. Oct 28, 2026: `pointer`, `brush`, `lock`, `bookmark` — FVS Selection — and `fvs-letters` — Show letters; Oct 26: `fvs-cell-rectangle`. Oct 22, 2026: `fvs-mirror-side / -above / -around` and `fvs-pattern-alternate / -pairs / -book` — FVS Rule › Mirror, the dashed line = a mirror; `fvs-rule-custom` came Oct 21). Earlier: 101 drawings (Oct 9, 2026: `mirror-vertical` — a horizontal dashed axis, arrows up and down, the top ↔ bottom partner of `mirror` (left ↔ right); FVS Rotate & mirror’s *Flip vertical* / *Mirror over the bottom edge* toggle. The count had lagged at 98 since Oct 8 — `variations` and others came in between. Oct 8, 2026: the node pills — `node-canvas` (a page), `palette` (a row of colour chips: the Palette node and "Pick from a palette", which no longer borrows `grid`), `node-element` (one tile with its mark — E1, Oct 9, 2026), `node-component` (the same tile repeated 2 × 2 — C3), `node-set` (cards stacked in order), `node-cell-rules`, `node-component-rule`, `node-repeat` (one tile repeated across and down — not `grid`), `node-composition`, `node-transform`; Export's pill uses `download`, the Grid pill `fvs-grid`, never `grid` — that one keeps the Library rail toggle; tool families `fvs-*`, `phrase-*`, `role-*` sit in the same file). Live catalogue: `/design-system/#icons`.
- **Cursors** (Diego, Dec 1, 2026 — a standing rule; `scripts/check.py` "cursors"). (1) **A keyword first**: `pointer`, `grab` / `grabbing`, `move`, `crosshair`, `text`, `not-allowed`, the `*-resize` family — the system draws them, at the pointer size and in the colours the user set in the system. (2) **A custom cursor only** when no keyword says the gesture (a turn) or a gesture's cursors must read as one family (the FVS free layers' handle: turn + four resizes). (3) **Drawn as the OS draws its own**: an SVG file beside its consumer (`fvs/cursor-*.svg`), 24 × 24 (`width` / `height` written on the `<svg>`), the path as a 1.5 px `#000` line over the same path as a 4 px `#fff` outline, round caps and joins, nothing else painted — the same in both themes, since an image cannot read `currentColor` or a token. (4) **Hotspot and fallback**: `cursor: url("…svg") 12 12, <keyword>` — the hotspot at the gesture's centre, the nearest keyword after it (a turn falls back to `grab` — Diego, Dec 1, 2026: you grab the corner to turn it; `alias` would say "a shortcut will be made"). (5) **Held through the drag**: while the gesture runs, the same cursor is set on `body` and its children (FVS: `body.fvs-free-dragging[data-free-act="…"]`), so it does not flicker to the arrow when the pointer leaves the handle. (6) No animated cursors, no cursor as a decoration. (7) **A cursor is a hint, never the only sign of a gesture** (Diego, Dec 10, 2026, O-113): what a cursor says must also read from the handle on screen and have a keyboard path (FVS free layers: the arrows and X · Y · Width · Height · Rotation). A custom cursor ignores the system's pointer size — accepted, since it is limited to one handle (O-112). A second tool that needs one moves the files to `shared/cursors/`. Ledger §2 (2026-12-01) and §3 (the free layers' family).
- **No typed glyphs as icons** (applied Oct 3, 2026): the RMX chip strip (`shared/palette.js`) draws `close` (xs) on `.rmx-x` and `plus` (sm) on `.rmx-add` — `palette.css` no longer sizes text there, it flex-centres the icon (measured 0px off-centre); a page must load `shared/icons.js` before `palette.js` or the two buttons are empty (they keep their `aria-label`). FVS: library remove × → `close`, figure card × → `close` and ⇄ → `swap`, rule chip ○● → `eye` / `eye-off` with `aria-pressed`, ↑↓ → `arrow-up` / `arrow-down`. FVS's quick-save circle (Component gallery, Element views, Element frame) is one 20px builder with `plus` / `check` / `close` at sm and a `--hit-min` `::before` hit area. Provisional choices behind this are open in `docs/DESIGN-DECISIONS.md` §1 (O-14 … O-18).
- **Layer card reorder** — `.org-layer-card--flush.is-draggable` with `.is-dragging` / `.drop-before` / `.drop-after`. Two implementations behind the same classes: FVS a pointer drag (since Oct 3, 2026), Living Path native HTML5 drag-and-drop. No shared reorder helper yet (maintenance queue, `docs/DESIGN-DECISIONS.md` §4).
- **Colour picker** (Nov 17, 2026; O-21, colour migration phase 3, piloted in TuneSutra) — `Organica.colorPicker.open(anchor, { value, label, onInput, onChange })` in `shared/colour-picker.js` + `.css` (load after `header.css` / `panel.css`; scripts `core → icons → colour-picker → palette` — OKLCH and Nearest RAL need `color.js` + `vendor/ral-classic.js`; a page without them gets them loaded by the picker the first time one of those modes is shown). An `.org-popover`, `position: fixed` in `<body>`, one-dropdown-open contract, Esc returns focus. Recent colours shared across tools (`organica.color.recent`, 10) + Palettes on top (P3/P4); Saturation and brightness square + Hue strip (THE knob, slider track measures); Hex · RGB · HSB · CMYK · OKLCH · Nearest RAL fields (the six value tiles; Nearest RAL takes a typed code) chosen by the in-picker **Values** menu (`role=listbox`, does not fire `organica:dropdown-open`; mode in `organica.color.picker-mode`); *Pick from screen* (hidden without the EyeDropper API); *Copy ‹mode› value*. No alpha (P5); OKLCH (P2), the contrast chip (P6) and *System picker…* (P7) later. **Everywhere since Nov 17, 2026** (Diego: *Yes, everywhere*): every page that loads `palette.js` loads it; `palette.swatch` uses it by default for chips (`nameOf`, `onOpen`) and colour rows (the swatch drives the hidden `#cp-*` input, which still fires `input` / `change`); `Organica.colorPicker.drive(button, input)` for a hand-built swatch (Colornet channels, Camo Turing layers); and a page-wide hook opens it from any remaining `<input type=color>` (FVS Variants, a cell's Custom colour). Opt out: `palette.swatch(…, { picker: 'native' })` or `data-picker="native"` on the input. **Value tiles** `.org-tiles` > `button.org-tile` (`__label` / `__value` / `__note`, `.is-copied`) in `panel.css`: read-only, 2 columns, a click copies (TuneSutra: Hex · RGB · HSB · CMYK · OKLCH · Nearest RAL; `Organica.colorPicker.valueText(hex, 'hex'|'rgb'|'hsb'|'cmyk'|'oklch')` — OKLCH needs color.js, its tile copies CSS `oklch(…)`). *Nearest RAL* = RAL Classic screen approximations (Wikipedia, CC BY-SA 4.0; `THIRD-PARTY-NOTICES.md`). Reference: `#colour-picker`.
- **Motion** — `--dur-instant/fast/base/slow/settle/reveal/stagger` and `--ease-standard/out/glide/overshoot-soft/overshoot/in-out` in `tokens.css` / `tokens.json`; durations collapse to 1ms under `prefers-reduced-motion`. Catalogue and demos: `#motion`.
- **Dim** (Nov 30, 2026, ledger §2 O5) — `--dim-opacity: 0.3` in `tokens.css`, the same in both themes: what steps back while one thing is edited in place (FVS's edit in context: the other Symbol cells, `fvs/fvs.css` `.is-cell-editing`). An opacity, not a scrim — work sheets stay light in dark mode; no transition (the sheet is redrawn on every edit).
- **Floatbar out-of-date state** (Oct 15, 2026, O-74) — `.org-floatbar__btn.is-stale`: a `--space-2` dot in `--active` (green, the active-state token — Diego, Oct 15, 2026), top-right at `--space-1` (`::before`; `::after` is the tooltip), fading at `--dur-fast`; the accessible name says why (*… — the rule changed*). It means *clicking makes something new*; first consumer FVS Generate components. `/design-system/#floatbar`.
- **Floatbar second layer** (Dec 3, 2026 — FVS *Cell fit*, ledger §2) — a group used in bursts can live **one press away**: a `.org-floatbar__btn--wide` toggle (its icon + a `chevron-up` turned 180° while open, `aria-expanded` / `aria-controls`, no `title`) opens a row of the bar's own `.org-floatbar__btn`s **above** it, on the flyout pane, a stadium like the bar, `role="group"` named as the toggle. Mark that row **`data-floatbar-layer`**: `Organica.floatbarPill` then gives it its own hover pill, and the main bar's pill rests on the open toggle (it ignores toggles inside a layer). Behaviour, FVS's: a **disclosure** — it stays open until the same toggle is pressed again (no outside click, no Esc), so not `Organica.popover`; a popover inside it (Anchor) still opens and is closed with it. Motion: open = rise + `--ease-overshoot-soft` at `--dur-settle`, buttons staggered `--i` × `--dur-stagger` / 2; close = fall + fade at `--dur-base` `--ease-out`; transform + opacity, `visibility` delayed so the close plays. No tail. The pill hook is shared (`shared/core.js`); the layer's look is FVS-local (`fvs/fvs.css` `.fvs-flyout--bar`) — one instance; a second tool with a second-layer bar is the cue to promote it to `floatbar.css` (`docs/CSS-RULES.md` (d)). `/design-system/#floatbar` (note).
- **A word in a floatbar button — `.org-floatbar__label`** (Dec 10, 2026 — ledger §2 O-155, `shared/floatbar.css`) — when a floatbar button shows a word instead of (or beside) an icon, the button is `.org-floatbar__btn--wide` and the word a direct `<span class="org-floatbar__label">`: `--font-display` at `--t-control-size` (the control typeface, Critical Rule *two typefaces*); the button's resting / hover opacity reaches it as its child; its `aria-label` contains the word. Used by the Graph menu's name (Rhizome, FVS Figure — with `.nc-graph-btn__label` beside it, the unsaved-dot hook), FVS's Project button in the Steps bar and FVS's selection bar. Promoted from three local copies (`.nc-graph-btn__label`'s font, `.fvs-selbar__word`, the Project name). `/design-system/#floatbar` (the *Selection* group's *More*, with a self-check on its font).
- **Floatbar mixed toggle** (Dec 1, 2026 — FVS Clip to cell over a selection, `docs/FVS-SYMBOL-CONTROL.md` §2 Q6) — `.org-floatbar__btn[aria-pressed="mixed"]`: the glyph at full opacity and no wash, between off (glyph dimmed) and on (the wash), for a toggle whose targets disagree; a press from mixed turns every target on. No token; not the `.is-stale` dot (that one means "the settings changed"). `shared/floatbar.css`; `/design-system/#floatbar`.
- **Floatbar anchored to a selection** (Dec 6, 2026 — FVS's selection bar, ledger §2 O-151…O-157) — a floatbar that follows what is picked rather than sitting at a screen edge: a plain `.org-floatbar` (its 48px, pane, pill and tooltips — no new variant, O-156), `role="toolbar"` named for what it acts on, **a child of `<body>`** (a `position: fixed` bar inside the transformed board would follow its transform), made once and updated in place (a press keeps its focus). **Placed in JS**: inline `left` (the bar's centre — the shared `translateX(-50%)` stays) and `top`, with `bottom: auto` in the tool's rule; measured from the targets' screen boxes in one `requestAnimationFrame`, re-run on pan / zoom / resize / the panels opening; kept clear of the other floatbars, the dock and `#panel`, `visibility: hidden` while the target is off screen. Above the target; **below it** when there is no room, and then it carries **`.org-floatbar--top`** so its tooltips open downward (its inline `top` wins over the variant's). Appear = `@starting-style` fade + a `--space-1` rise (`opacity` / `translate`, `--dur-fast` `--ease-out`); `pointer-events: none` during a drag that must reach what is under it. Its buttons press the panel's own controls and read their state (`aria-pressed`, `aria-disabled`) — the bar owns no state. **If you rewrite its content**, keep `Organica.floatbarPill`'s `.org-floatbar__ind` (it is inserted once per bar). FVS-local (`fvs/fvs.css` `.fvs-selbar`); a second anchored bar in another tool is the cue to promote the placement (`docs/CSS-RULES.md` (d)). Its words (*More*, *Rotate*, *Lock*, the Tape modes) are the shared `.org-floatbar__label` (below; O-155 — `.fvs-selbar__word` is gone).
- **The frameless icon seg** (FVS-local, Dec 1, 2026 — ledger §3) — `.fvs-sel-iconseg` (the Selection's Cells and Flip): a `.seg-ctrl` of icon `.seg-btn`s with no outer frame; the picked option keeps the seg's ink fill and a paper icon (`--track-bg` measured 1.38–1.46:1 on the panel). One instance; it becomes a shared `.seg-ctrl` variant at a second.
- **States and behaviours** — selected = ARIA, one focus ring, armed two-click (`[data-armed]`), hold to confirm (`[data-hold]`, Oct 5, 2026: `Organica.HOLD_MS` = 1000 is an interaction threshold, not a `--dur-*` token, so it never collapses under reduced motion; the ring fill is linear, the run-back `--dur-fast`), keyboard table, floatbar order: `#states`, `#behaviours`.
- The full audit that produced these: `docs/audit-2026-10/`.
- **Segmented control, gated option** (Oct 6, 2026) — `.seg-btn[aria-disabled="true"]` looks like `.seg-btn:disabled` (opacity .42, `not-allowed`, no hover wash) but stays focusable; its `title` + `aria-description` give the reason ("Square needs circle or hexagon cells"), the handler ignores the click. `disabled` only when there is nothing to explain. `/design-system/#seg-ctrl`; ledger §2.
- **Segmented control, several on — `.seg-ctrl--multi`** (Oct 15, 2026, Diego) — independent toggles: each `.seg-btn` its own `aria-pressed` (set by the tool, with `data-aria-own`), the group `role="group"` + `aria-labelledby`; spaced `--space-1`, each button its own `--radius-sm`, equal widths, wraps; `[data-locked]` = pressed and fixed (say why in `aria-description`). First consumer: FVS Rule › Axes › Turns. `/design-system/#seg-ctrl`; ledger §2.
- **Segmented control, as wide as its buttons — `.seg-ctrl--fit`** (Nov 20, 2026, Diego) — `flex: none; width: max-content; max-width: 100%`, its buttons `flex: none` (after `--multi`, so a multi set's chips keep their width and still wrap); works in a flex row and in a block; each use keeps its own button padding. Replaces four local copies (TuneSutra `.ts-subnav` / `.ts-filter` / Explore's Mood chips, `.fb-tester .seg-ctrl` in `shared/floatbar.css`, Living Path `#glyphTools .seg-ctrl`); widths measured identical before / after. `/design-system/#seg-ctrl`; ledger §2.
- **Segmented control, hidden options and icon-only tips** (Oct 22, 2026, Diego) — an option the current settings cannot run, with nothing for the user to fix, is `hidden` (`.seg-btn[hidden] { display: none }`), not gated; the rounded ends follow the first / last *visible* button (`:where(:nth-child(1 of :not([hidden])))` / `:nth-last-child(…)`, a lone visible button rounded both ends; `:where()` keeps (0,1,0) so `.seg-ctrl--multi` chips still win), and the tool hides a row left with one option. An **icon-only** button (`data-icon-slot` + `aria-label`, **no `title`** — the app's browser shows no native one) gets the floatbar's instant tooltip: `::after` with `content: attr(aria-label)` on `:hover` / `:focus-visible`, `--ink` on `--paper`, `--fs-small`, `--space-1` / `--space-2`, `--radius-sm`, `--space-3` above; the end buttons anchor it to their own edge (not clipped by `#panel`); a gated button shows none and keeps its reason in `title`. **Dec 1, 2026 (G1)**: the same tip on an icon-only **`.org-btn--icon[data-icon-slot]`** in a panel (`:is(.seg-btn, .org-btn--icon)[data-icon-slot]`, the end buttons anchored the same way) — first consumer the FVS Selection's head (Lock cells · Detach · Back to the grid · Save selection… · Save as asset… · Clear ‹n› cells · Delete saved selection), its Rotation and order rows. Consumers: FVS Grid shape, Rule › Mirror › Mirror · Pattern (icons `fvs-mirror-side / -above / -around`, `fvs-pattern-alternate / -pairs / -book`), Checkerboard's *Start at*. `/design-system/#seg-ctrl` (self-checked: hidden = `display: none`, the visible end rounded, the tip rule reads `attr(aria-label)`, no `title`); ledger §2, 2026-10-22.
- **Two-handle slider — `Organica.dualRange`** (Oct 15, 2026, Diego) — `shared/dual-range.js` + `.org-dual` in `panel.css`: a From–To span on the one-handle slider's well and knob, detent dots, two `role="slider"` knobs named *&lt;label&gt; from / to*, read-only readout beside it. Consumer: FVS Rule › Axes (Free angles › Angles, Scale › Sizes). `/design-system/#dual-range`; ledger §2.
- **Hover and pressed** — three tiers, one wash (`--track-bg`), border hover `--ink`, `:active` one grey step, every hover rule behind `@media (hover: hover)` and `:where(:not(:disabled))`. See `/design-system/#hover` and `docs/audit-2026-10/HOVER.md`.
- **Drop feedback** — `.drag-over` (`shared/shell.css`), set by `Organica.canvasDropZone` (`shared/canvas.js`): a dashed `var(--ink)` outline, inset. A bare class since Nov 19, 2026 (O-88), so any drop target gets it — the canvas area and TuneSutra's Make › From an image. Colornet keeps its own `--tool` override. It holds steady while the pointer crosses the target's children: `canvasDropZone` counts dragenter / dragleave and clears only at zero, on drop or on `dragend` (Nov 20, 2026). Reference: `/design-system/#canvas-stage`.
- **Shared behaviours (core.js, self-running):** `Organica.a11y` (ARIA mirrors of class state, keyboard on `[role=button]`), `Organica.modal` (focus management), one-dropdown-at-a-time, `Organica.armed`.

## Header — site links and the tools menu (Nov 24 · Dec 23, 2026)

The header is one component (`shared/header.css` + `header.js`, live reference `/design-system/#header`). A page that introduces the product — today only the home — also carries **site links**: `<nav class="org-header__links" aria-label="Site">` after the logo, display face, `--fs-medium`, `--mid` → `--ink` on hover, `--space-7` apart. It has the same nav button and mega menu as every tool (Diego, Dec 23, 2026; ledger §2).

- **Active tools only.** `Organica.toolState` (`shared/tools.js`: `isActive(path)`, `set(path, on)`, `pull()`, event `organica:tools`) decides what the menu lists. The owner switches each tool on `/hub/`; the state is the Supabase table `tool_state` (`scripts/sql/tool-state.sql`), cached in `organica.tools.active`. With no row the default is Organic Visual System and Organic Palette. An inactive tool still opens at its address.
- **Below 900 px** the site links hide and appear as a row in the menu's foot (`.org-mega__foot-row--site`), without those already listed as tools. The home's menu has no Explorations row.
- **No active tool:** the button gets `data-empty`; a header with site links hides it above 900 px.
- **The sheet** scrolls when it is taller than the window (`max-height: calc(100vh - var(--header-h))`).

The compact site menu of Dec 1, 2026 (`.org-header__nav--links`, `.org-header__menu`, `mountLinksMenu`) is removed. Test: `scripts/test-hub-tools.mjs`.

## Breakpoints (Dec 1, 2026)

The suite's viewport widths. **Documentation, not tokens**: a custom property cannot be read inside `@media`, so the scale lives here and in the sheets that use it (ledger §2, 2026-12-01).

| Width | What changes there | Where |
|---|---|---|
| **600** | Phone ↔ large phone / small tablet: the header tightens (smaller pattern dots); the home goes from one column to two where content pairs | `shared/header.css` `max-width: 600px`; `index.html` |
| **768** | The tools' **mobile gate** (Tool template only; a page opts in) | `shared/mobile-gate.css` |
| **820** | The header's gutter widens; the home's side margins follow | `shared/header.css` `max-width: 820px`; `index.html` |
| **900** | The header's site links move into the tools menu's foot below it; the home's desktop layout (three columns, the five steps in a row, the demo beside its controls) | `shared/header.css` `max-width: 900px`; `index.html` |
| **1100** | The tools mega menu re-flows to three columns (two at 600) | `shared/header.css` `max-width: 1100px`, `600px` |

- **How to write them.** A shared sheet states a step as `max-width: N` (applies at ≤ N). A page laid out **mobile first** — the base is a phone, each step adds — steps up at `min-width: N + 1` (601, 821, 901), so it changes at the same pixel as the header.
- **Only these.** A new width is a question for Diego, as a token would be. Known off-scale values: `shared/floatbar.css` 480, `shared/header.css` 640 (ledger §4).
- **Mobile first** is the home's layout (Dec 1, 2026), not yet a suite rule: the tools are desktop-only behind the gate, the other pages are one column already.

## Logo mark and favicon

**The logo mark is the 0rganic4 monogram** (Nov 24, 2026; designed on the *0rganic4 — animated logotype* canvas, page *Monogram 04*). At rest it is the circle the header always had — 24px, `--ink`, so it follows the theme. Hovered (or reached with the keyboard, `:focus-visible`) through its `.org-header__logo` link it plays one loop of about 2.1 s and keeps looping while hovered; on leave it finishes the loop and rests on the circle. The loop is one Element of Overprint, a round-capped stroke (a circle at length 0, a pill when stretched): **1** the circle · **2** shrinks to a smaller red circle and, without stopping, **3** stretches into a teal pill · **4** the pill copies itself, the six copies open about the centre in six riso inks, overprinted, and turn once, fast · **5** they close straight back into the circle.

- **Code:** `shared/monogram.js` (`Organica.monogram.mount(host, opts)` → `{ play, stop, frame, destroy }`; `frameSVG(ms, opts)`), auto-mounted on every `.org-header__mark` of a page that loads it — since Nov 25, 2026 every page with the header (33 pages + `shared/_template.html`, loaded just before `tools.js`) and `/design-system/`. CSS: `shared/header.css` (`.org-header__mark.org-monogram-host`, `.org-monogram`, `.org-monogram__pill`).
- **Colour:** the rest circle is chrome (`stroke: currentColor` on `color: var(--ink)`). The inks are the mark's artwork, fixed hex in the module (`INKS`: teal `#67c3b7`, red `#e5000d`, yellow `#fff23f`, pink `#ff48b0`, blue `#1a439b`, violet `#8f6aa5`) — not tokens (ledger §3).
- **Blend, both themes:** the SVG is `isolation: isolate` and the pills `mix-blend-mode: multiply`: they multiply only with each other, never with the header behind, so one rule reads true on light and dark.
- **Motion:** artwork, like the hero loops — a JS timeline in ms with a sine ease, no `--dur-*` (ledger §3). Never starts under `prefers-reduced-motion`, and snaps to the circle if that is turned on mid-loop.
- **Accessibility:** the SVG is `aria-hidden`, `focusable="false"`; the link's accessible name stays "Organica". The user starts and stops the motion, and it ends within one loop of leaving (WCAG 2.2.2).
- Live reference: `/design-system/#logo-mark` (the five steps as still frames, light and dark, and a live mark to hover).

**Favicon.** `/favicon.svg` is step 4, the rosette fully open (`Organica.monogram.frameSVG(1999)`, viewBox trimmed to the mark): six pills overprinted, readable on light and dark tab bars, so it has no `prefers-color-scheme` variant any more. `/favicon.ico` (16/32/48, PNG entries) is the same frame rasterised, for browsers that do not read SVG. Every page links both after the viewport meta (`shared/_template.html` too). It follows the mark: redraw both from `frameSVG` when the monogram changes. (Oct 12, 2026; redrawn Nov 24, 2026 — before, both were the `--ink` disc.)

## Revision history

The "Last updated" chain as it stood until October 13, 2026, moved here verbatim (ledger §2, 2026-10-13: the line at the top is one entry; the history lives here). Newer entries are added at the top of this list.

> Last updated: December 10, 2026 (DOCUMENT, O-155) — the shared floatbar word `.org-floatbar__label` (`--font-display` at `--t-control-size`) under *Icons, motion tokens and behaviours*; `.fvs-selbar__word` gone, `.nc-graph-btn__label` keeps only the unsaved-dot / ellipsis hook; `/design-system/#floatbar` example + self-check; no token changed. Earlier entries: **Revision history** at the end of this file.

> Last updated: December 6, 2026 (DOCUMENT, FVS Symbol selection bar, O-151…O-157) — **Floatbar anchored to a selection** (a floatbar placed in JS: a child of `<body>`, inline `left` / `top`, `.org-floatbar--top` when it sits below) under *Icons, motion tokens and behaviours*; no token, no shared sheet, no `/design-system/` entry changed.

> Last updated: December 6, 2026 (DOCUMENT, FVS Paper gradient as its own layer, O-141…O-146) — `palette.swatch` attach mode's `opts.gradient` (`setGradient`, `setGradientDisabled`) beside `opts.pattern`, the row order, FVS's Paper row without a hex field — under *Colour*; `Organica.shadeEditor` options `parts` / `section` / `flat` — §5h; icon `gradient` (151 drawings); no token changed.

> Last updated: December 4, 2026, night (DOCUMENT, FVS Element board sections in FigJam's look) — the six saturated `--section-*` replaced by **five very light tints** `--section-lilac/yellow/mint/blue/pink` (light + dark; White = `--paper`, the default, no token); the filled section `.nc-frame--filled` now a `--paper` / tint background with a 1px `--border-strong` edge, selected in `--guide`; its name a **title pill** `.nc-frame__label--title` above the frame (the morning's `--tab` removed) — under *Colour* (the `--section-*` bullet after `--port-*`). Earlier the same day: the first sections (six colours, the tab, icon `tidy`, 150 drawings). Earlier entries: **Revision history** at the end of this file.

> Last updated: December 3, 2026 (DOCUMENT, FVS *Cell fit*) — the floatbar **second layer** (`[data-floatbar-layer]`: its own hover pill from `Organica.floatbarPill`; FVS's Cell fit the first, a disclosure that stays open) under *Icons, motion tokens and behaviours*; icon `fvs-cell-fit` (149 drawings); no token changed. Earlier entries: **Revision history** at the end of this file.

> Last updated: December 1, 2026 (DOCUMENT, the responsive home) — the breakpoint scale written down (600 · 820 · 900 · 1100, + 768 the tools' gate) — new section *Breakpoints*; the home laid out mobile first, without the mobile gate (ledger §2, §3); no token changed.
>
> Last updated: December 1, 2026 (DOCUMENT, the compact site menu) — the header's site links and, below 900 px, the compact site menu (`.org-header__nav--links` + `.org-header__menu`, `Organica.popover`) — new section *Header — site links and the compact site menu*, `/design-system/#header`; no token changed. Before: December 1, 2026 (DOCUMENT, FVS free layers + the Selection as icons) — icons **148 drawings** (11 new, `trash` / `mirror` / `mirror-vertical` redrawn suite-wide); the icon-only hover name also on `.org-btn--icon[data-icon-slot]`; the floatbar's `aria-pressed="mixed"`; the **Cursors** rule — all under *Icons, motion tokens and behaviours*; no token changed. Before: December 1, 2026 — `--dim-opacity` (0.3, both themes; FVS edit in context, ledger §2 2026-11-30 O5) named under *Icons, motion tokens and behaviours*. Earlier entries: **Revision history** at the end of this file.

> Last updated: November 25, 2026 — the readout `.org-out` gets its reference entry (`/design-system/#readout`, O-72) and is described in §5d; `.org-cpick` and `.org-monogram-host` named in their entries; no token changed.

> Last updated: November 21, 2026 — palettes whole in every tool: `Organica.paletteKit` (`shared/palette-kit.js`, strip + roles), the shade editor in nine tools (hosted between panel sections), `Organica.shading` overlays, `Organica.plateExport.inksOf` / `plateSVG`, `palette.library()` without built-ins, 9 colours per strip; the list reorder `Organica.reorder` (`shared/reorder.js`, `.org-reorder*` in `panel.css`) — §5h, `/design-system/#reorder`; no token changed.

> Last updated: November 21, 2026 (evening) — the Wash's **Colour by** + **Mix**, Wash over in TuneSutra and FVS (one wash over the Component) — §5h; no token changed. Before: November 21, 2026 — the shade editor's fourth Type **Wash** (`type: 'field'`; names confirmed Nov 21, O-92) and `Organica.isoContours` / `simplifyRing` in `core.js` — §5h; no token changed. Before: November 20, 2026 — the shade editor `Organica.shadeEditor` (`shared/shade-editor.js`) and its stop bar `.org-stopbar` in a new sheet `shared/shade-editor.css` (promoted from TuneSutra's local `.ts-stopbar`; used by TuneSutra and FVS) — §5h, `/design-system/#shade-editor`; no token changed.
> Last updated: November 19, 2026 — spacing step `--space-9` (48px, + `.mt-9` / `.mb-9`) and the shared data table `.org-table` (`shared/page.css`, promoted from Admin; `prose.css` tables now `:not(.org-table)`), both decided by Diego for the Hue × tone lab (ledger §2); `/design-system/#spacing`, `#data-table`.
> Last updated: November 17, 2026 — Organica's own colour picker `Organica.colorPicker` (`shared/colour-picker.css/.js`, O-21, colour migration phase 3, piloted in TuneSutra; `palette.swatch({ picker: 'organica' })` → `.rmx-color__pick`), shared value tiles `.org-tiles` / `.org-tile` (`panel.css`), RAL Classic data `shared/vendor/ral-classic.js` (CC BY-SA 4.0), icon `eyedropper` (131 drawings); `/design-system/#colour-picker`; no token changed.
> Last updated: November 17, 2026 — icon `save` (keep it in the library: TuneSutra's floatbar *Save palette* + popover `#save-popover`, Genesis *Save to library*; 130 drawings); no token or shared component changed.
> Last updated: October 28, 2026 — FVS Symbol bar: a *Tool* group (Select · Brush, `aria-pressed`, V / B) first in `#fb-symbol-actions`, the Brush button's thumbnail `.fvs-brush-thumb` (FVS-local, `--icon-xl`); icons `pointer`, `brush` (129 drawings); no token changed.
> Last updated: October 28, 2026 — floatbar top variant `.org-floatbar--top` (navigation under the header, tooltips and popovers below; FVS's steps, O-63; `/design-system/#floatbar-top`); icon `fvs-letters` (127 drawings); FVS-local `.is-brush` / `.fvs-rail__note.is-info` / `.fvs-sug-bar`; no token changed.
> Last updated: October 27, 2026 — select picker: groups and row hints (`rowHtml` + `.pi-name .pi-hint`, canvas formats in Loom and FVS); `Organica.notice()` returns `{ el, close }`; no token changed.
> Last updated: October 22, 2026 (segmented control: `.seg-btn[hidden]` with the ends on the visible buttons, the icon-only `::after` tooltip from `aria-label`; icons `fvs-mirror-side / -above / -around`, `fvs-pattern-alternate / -pairs / -book`, `fvs-rule-custom` — 123 drawings; FVS-local `.fvs-rule-opts`; no token changed); October 15, 2026 (floatbar `.is-stale` — O-74, FVS Generate components); October 13, 2026 (icons `fvs-tile` · `fvs-snap`, then `fvs-tile-grid / -brick / -halfdrop` · `fvs-turn-none / -alternate / -quarter` (`581f22c`) and `pad-horizontal / -vertical / -sides / -left / -top / -right / -bottom` (`05fa0ae`, FVS Cell properties Padding), **116 drawings** — Icons; the FVS-local readout units `data-unit` / `data-unit-before` added in `1e715bb` were rejected and removed in `3b5b783` — O-70 a, no unit convention; no token changed); October 11, 2026 (FVS step boards on the node board's stage + `chordShim` public — §5g; the Symbol's floatbar Variations button and its count badge `.fvs-count-badge` removed); October 10, 2026 (the sheet pile — `--sheet-line` / `--sheet-page` / `--sheet-line-w` / `--sheet-gap` / `--sheet-pile` / `--sheet-pile-depth` — and the paper board `--canvas-paper`, FVS only: the pile replaces `--stage-shadow` there, no blur; §4 table, `/design-system/#color`); October 9, 2026 (icon `mirror-vertical`, 101 drawings — Icons; FVS Rotate & mirror uses `rangeRow` + `org-btn--icon` `aria-pressed` toggles, no new class or token); October 9, 2026 (the capped card — `.nc-node--capped`, a non-pill node type with `meta.icon`: the pill's round cap + the name on the card's own paper; FVS Figure / Variation, Figure in Content in the node bar — §5g, `/design-system/#node-canvas`); October 9, 2026 (node-bar items are tiles, not pills — `body.tile(meta, label)`, `.nc-nodebar__item--tile`, `.nc-tile__icon` / `__label`, `meta.barIcon`; `body.pill` / `pillAttrs` / `.nc-pill__cap` removed; node-bar hint line removed — §5g, `/design-system/#node-canvas`); October 8, 2026 (every node but the Figure is a pill — Foundation, Content, Rules, Output; body helpers `thumb` / `stack` / `pill` / `pillAttrs`; one-fact line rule; dead nodes `.is-isolated`; node-bar pill items; `[data-ink]` mapping attribute-only; no hover motion on the board; floatbars opaque with a cached shadow; 98 icons — §5g, Icons, `/design-system/#node-canvas` · `#node-bodies`); October 8, 2026 (node pill for the Foundation nodes: `meta.pill` / `meta.icon`, `.nc-node--pill`, icons `node-canvas` / `palette` — §5g, `/design-system/#node-canvas`; node bodies, Foundation group: `Organica.nodeCanvas.body` + `.nc-body*` — §5g, `/design-system/#node-bodies`; `Organica.loomGridThumb` also takes a resolved grid); October 8, 2026 (Principles added at the top; node card = tinted head in the card’s ink + gesture motion — §5g); October 8, 2026 (node card: ports and body in one row, port labels outside the card — §5g; the seven `--port-*` named in full; FVS child Figures use no new token or shared class); October 8, 2026 (`Organica.selectPicker` `opts.signal`; node board `wireLabel` → `.nc-wire__label`, ports in the tab order with `onPortDblClick`, connect reasons without a stop — `/design-system/#node-canvas`, SHARED-COMPONENTS §2d); October 7, 2026 (Rhizome on the node board — the second consumer; `Organica.nodeCanvas.nodeBar` / `search` / `portFor` + `.nc-nodebar__*` / `.nc-search*` promoted from FVS, shown in `/design-system/#node-canvas`; API in `docs/SHARED-COMPONENTS.md` §2d); October 7, 2026 (the node board `Organica.nodeCanvas` + `shared/node-canvas.css`, `/design-system/#node-canvas`; the seven `--port-*` tokens; the left dock `.org-dock`, `#dock`; 12 node-graph icons, 87 drawings — all on branch `figure-graph`, see §5g); October 7, 2026 (the FVS rule atlas, `/design-system/_fvs-rules.html`, linked from `#fvs-rules`); October 6, 2026 (FVS Library view: `library` icon, 75 drawings, `.icon-btn.is-armed`; FVS Cell shape: six `fvs-*` icons; `.seg-btn[aria-disabled="true"]` = a gated option that keeps its reason; earlier: Oct 3 RMX chips draw `close` / `plus`, `swap`, `pattern`)
> (§5f, templates, added; the "Page on a field" variant and the FVS field added to it the same day. §1 and §3 — one typeface — and the §5 accent
> table are **known stale**: the two-typeface rule is in the appendix at the end, and the rewrite is
> queued in `docs/DESIGN-DECISIONS.md` §4; it waits on O-2 / O-3.)
