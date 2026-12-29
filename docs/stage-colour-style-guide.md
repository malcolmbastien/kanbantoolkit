# Stage colour style guide

Six top-level stages run across a board: **Ideas**, **Explore** and **Ready to commit** in the
Discovery flow, then **Committed**, **In Progress** and **Done** in Delivery. Each stage owns one
colour family so the stages stay easy to tell apart — including for people who are colour-blind or
hard of seeing colour — and the family follows the stage through columns, chips, dots, progress
bars, the Timeline lens and the Flow view.

This guide records the recommendation from Google Stitch (MCP project
`8356424489917858720`): **Accessible Stage Palette — Option A (Architectural Neutral)** replaces
the bright berry magenta of **Ready to commit** with a warm taupe, and maps the result to the app's
tokens.

## The palette

| Stage | Family | Light: Header / Surface / Accent / Ink | Dark: Header / Surface / Accent / Ink |
| --- | --- | --- | --- |
| **Ideas** | Cool Slate | `#e2e8f0` / `#f8fafc` / `#64748b` / `#0f172a` | `#334155` / `#1e293b` / `#94a3b8` / `#f8fafc` |
| **Explore** | Warm Gold / Ochre | `#fef08a` / `#fefce8` / `#ca8a04` / `#422006` | `#713f12` / `#1c1917` / `#facc15` / `#fefce8` |
| **Ready to commit** | Warm Taupe | `#e7e5e4` / `#f5f5f4` / `#78716c` / `#292524` | `#292524` / `#1c1917` / `#a8a29e` / `#f5f5f4` |
| **Committed** | True Blue | `#bfdbfe` / `#eff6ff` / `#1d4ed8` / `#172554` | `#1e3a8a` / `#0f172a` / `#60a5fa` / `#eff6ff` |
| **In Progress** | Burnt Terracotta | `#fed7aa` / `#fff7ed` / `#c2410c` / `#431407` | `#7c2d12` / `#1c1410` / `#fb923c` / `#fff7ed` |
| **Done** | Emerald | `#a7f3d0` / `#ecfdf5` / `#047857` / `#022c22` | `#064e3b` / `#022c22` / `#34d399` / `#ecfdf5` |

Legacy **Backlog** is Ideas slate and legacy **Not Started** is Committed blue. Discovery columns
keep dashed frames on the warm scratchpad ground; Delivery columns keep solid frames on the flat
operational ground.

## Why these six

- **One family per column.** Slate, yellow-gold, warm taupe, blue, burnt terracotta and emerald —
  no two columns share the green/teal/cyan family and no two share the
  blue/indigo/violet/purple family.
- **Hue and lightness both separate the family.** Gold and taupe are the warm holding tones,
  emerald and slate are mid, blue and terracotta are dark. Warm Taupe `#78716c` replaces Berry
  Magenta as an architectural, neutral holding gate. The light and dark accent sets were checked
  against protanopia, deuteranopia and tritanopia simulations at small dot and chip sizes.
- **Reserved signals stay separate.** Rose means Blocked / WIP breach in both Discovery and
  Delivery, amber means Warning / At-Limit / Unowned, and emerald means Done. Stage colours never
  carry status, rollup, WIP or warnings.
- **Colour is never the only cue.** Stage names stay visible on columns and chips, Discovery uses
  dashed frames, Delivery uses solid frames, and Ready to commit keeps its dashed queue-gate
  treatment. Labels, icons and text carry the meaning wherever a mark is small.


## Delivery progress and charts — unified with the columns

A Google Stitch review (project `448764971023719070`) once proposed a separate chart palette —
slate for Committed, indigo for In Progress and sage green for Done. On the real board that reused
slate from Discovery's **Ideas** and did not match the Delivery columns' blue, burnt terracotta and
emerald. Progress describes the same stages as the columns, and the six column families must stay
distinct across both boards, so the separate chart palette is retired.

Delivery progress bars, the Cumulative Flow diagram, the drawer's Flow split, status pips and
dashboard chart marks now read `STAGE_STACK`, which is the same six-family column palette as the
board. Delivery progress uses Committed blue, In Progress burnt terracotta and Done emerald;
Discovery keeps slate, yellow-gold and warm taupe, and neither board borrows the other's families.

| Delivery progress role | Family | Light | Dark |
| --- | --- | --- | --- |
| **Committed / Not started** | True Blue | `#1d4ed8` | `#60a5fa` |
| **In Progress** | Burnt Terracotta | `#c2410c` | `#fb923c` |
| **Done** | Emerald | `#047857` | `#34d399` |
| **Neutral track** | Chart Track | `#e2e8f0` | `#334155` |
| **Gridlines** | Chart Grid | `#f1f5f9` | `#1e293b` |
| **Axis text** | Chart Axis | `#64748b` | `#94a3b8` |

The neutral track, gridlines and axis text keep the `--color-chart-{track,grid,axis}` furniture
tokens in `src/index.css` and `src/dark.css`; there are no separate chart stage-colour tokens. The
palette is shared by the initiative progress bars, the Cumulative Flow diagram, the drawer's Flow
split, status pips and dashboard chart marks; column headers, stage chips and the Timeline keep
their same column stage families.

## Discovery columns on warm paper

On the warm `#f4f2ed` Discovery canvas the pale light column washes blended into the paper. The
Stitch screen **Darker Discovery Columns on Warm Paper** moved the three Discovery columns to
deeper light-only fills, 300-step headers and 400/500-step dashed borders; white cards and the
stage accents stay unchanged, and Delivery plus the dark theme stay as they were.

| Stage | Light column surface | Light header | Light dashed border | Header ink | Accent |
| --- | --- | --- | --- | --- | --- |
| **Ideas** | `#e9edf3` | `#cbd5e1` | `#94a3b8` | `#0f172a` | `#64748b` |
| **Explore** | `#f8f1c7` | `#fde047` | `#eab308` | `#422006` | `#ca8a04` |
| **Ready to commit** | `#f5f5f4` | `#e7e5e4` | `#78716c` | `#292524` | `#78716c` |

Header contrast is AA. Explore and Ready to commit also darken their header controls to
yellow-900/800 and stone-800/700 with 400-step hover washes so the controls stay readable and
visible on the darker headers. Stitch rejected 400-step body fills (too heavy against white cards)
and changing Delivery on its cool `#e9eef5` ground (unnecessary). The tokens live in
`src/index.css` as `--color-discovery-{ideas,explore,ready}-{surface,header,border}` with dark
overrides in `src/dark.css`: Ideas and Explore keep their previous dark values, while Ready to
commit uses the taupe `#292524` header, `#1c1917` surface and `#a8a29e` border and accent.

## Discovery vs Delivery chrome

A second Stitch screen in the same project — **Discovery vs Delivery — Sub-nav & Canvas Accent
Recommendation** — answers how Discovery should read apart from Delivery without competing with
the six column families.

**Primary signal: the Discovery sub-nav bar** wears warm parchment and a 2px warm-stone bottom
stripe instead of Delivery's cool neutral bar. The canvas keeps its warm paper identity; dashed
Discovery frames and the **Discovery Mode** pill remain the non-colour cues.

| Surface | Light | Dark |
| --- | --- | --- |
| **Discovery sub-nav background** | `#f7f4ec` | `#24211d` |
| **Discovery sub-nav hairline** | `#d6cfc2` | `#3a352e` |
| **Discovery 2px accent stripe** | `#a89f91` | `#8c8273` |
| **Discovery primary ink / icon** | `#44403c` | `#e7e2d8` |
| **Discovery Mode pill** | `#ede8dc` | `#332e28` |
| **Mode pill ink** | `#44403c` | `#d6cfc2` |
| **Option action (warm fill)** | `#44403c` background / `#ffffff` text | `#d6cfc2` background / `#24211d` text |
| **Discovery canvas ground** | `#f4f2ed` (unchanged) | `#1c1a17` |
| **Discovery canvas dot** | `#d9d4c8` (unchanged) | `#2e2a24` |

For comparison, Delivery keeps its cool neutral bar: white-ish `#ffffff` / `#e2e8f0` on `#e9eef5`
in light and `#1a202c` / `#2d3748` on `#131720` in dark.

**Why warm stone:** current indigo looks too cool and operational and blends Discovery into
Delivery's blue-slate identity. Warm taupe, yellow-gold, amber and rose already belong to
**Ready to commit**, **Explore**, warnings and Blocked/WIP breach. A saturated
full-bar fill would compete with the column headers and cards; warm parchment, a stone stripe,
the mode pill and warm ink distinguish Discovery quietly. AA contrast holds for the sub-nav ink
pairs: `#44403c` on `#f7f4ec` (9.6:1) and `#e7e2d8` on `#24211d` (11.4:1).

The warm fill is reserved for the bar's primary **Option** action, not its reading controls.
**Activity** and **Filters** keep the same quiet slate border/surface chrome and indigo active
state as **Detail**, **Connections**, **Edit layout** and **Board settings**, so the right-hand
controls read as one set on both Discovery and Delivery.

## Implementation map

The palette lives in one place in the client: `src/lib/colors.ts`.

- **Accents** use the `--color-stage-ideas`, `--color-stage-explore`,
  `--color-stage-ready-to-commit`, `--color-stage-committed`, `--color-stage-in-progress` and
  `--color-stage-done` variables, defined for the light theme in `src/index.css` and lifted for
  the dark theme in `src/dark.css`. `STAGE_COLOR`, `STAGE_ACCENT`, `STAGE_STACK` and the
  Timeline's `STAGE_BAR` border/dot all read them.
- **Headers, surfaces and ink** use the Tailwind family steps in `STAGE_COLUMN` and the related
  stage maps. `src/dark.css` carries the dark ramps for the stone (warm taupe) and orange families
  and the initiative-section tint tokens for In Progress orange.
- **Stage marks** — chips, pills, header dots, progress pips and chart marks — read the same
  families through `stageChip`, `STAGE_PILL`, `STAGE_DOT`, `BUCKET_DOT` and `STAGE_STACK`.
- **Discovery chrome** reads `--color-discovery-bar*` tokens defined in `src/index.css` and
  `src/dark.css`; the warm canvas and dot grid use `--color-discovery-ground` and
  `--color-discovery-dot`.
- **Contrast** is checked in `src/lib/legibility.test.ts`; the stage accent vars and dark ramps
  are covered there alongside the existing contrast floor.
