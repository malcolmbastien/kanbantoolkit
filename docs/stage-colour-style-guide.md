# Stage colour style guide

Six top-level stages run across a board: **Ideas**, **Explore** and **Ready to commit** in the
Discovery flow, then **Committed**, **In Progress** and **Done** in Delivery. Each stage owns one
colour family so the stages stay easy to tell apart — including for people who are colour-blind or
hard of seeing colour — and the family follows the stage through columns, chips, dots, progress
bars, the Timeline lens and the Flow view.

The palette is Google Stitch's **Unified Six-Stage Palette — Delivery & Discovery** (project
`448764971023719070`). It supersedes both the earlier **Accessible Stage Palette — Option A** and
the short-lived separate Delivery chart palette: Discovery owns plum/violet, amber/gold and warm
taupe; Delivery owns calm slate, confident indigo and clear green. No family is shared between
the two boards, and progress uses the same family as its column in a lighter, luminance-calibrated
segment tone.

## The palette

Stitch's exact tokens: a surface, border, accent and progress segment for each stage in both
themes.

| Stage | Family | Light: Surface / Border / Accent / Segment | Dark: Surface / Border / Accent / Segment |
| --- | --- | --- | --- |
| **Ideas** | Plum / Soft Violet | `#faf5ff` / `#e9d5ff` / `#7e22ce` / `#a855f7` | `#2e1065/40` / `#6b21a8` / `#c084fc` / `#c084fc` |
| **Explore** | Amber / Gold | `#fffbeb` / `#fde68a` / `#b45309` / `#f59e0b` | `#451a03/40` / `#92400e` / `#fbbf24` / `#fbbf24` |
| **Ready to commit** | Warm Taupe / Stone | `#f5f5f4` / `#d6d3d1` / `#78716c` / `#a8a29e` | `#292524/60` / `#57534e` / `#a8a29e` / `#78716c` |
| **Committed** | Calm Slate | `#f8fafc` / `#cbd5e1` / `#64748b` / `#94a3b8` | `#1e293b/60` / `#475569` / `#94a3b8` / `#64748b` |
| **In Progress** | Confident Indigo | `#eef2ff` / `#c7d2fe` / `#4f46e5` / `#6366f1` | `#1e1b4b/50` / `#4338ca` / `#818cf8` / `#818cf8` |
| **Done** | Clear Green | `#f0fdf4` / `#bbf7d0` / `#15803d` / `#22c55e` | `#052e16/50` / `#166534` / `#4ade80` / `#4ade80` |

Legacy **Backlog** is Ideas plum/violet and legacy **Not Started** is Committed slate. Discovery
columns keep dashed frames on the warm scratchpad ground; Delivery columns keep solid frames on
the flat operational ground.

## Why the unified palette

- **Two boards, six unique families.** Ideas violet/plum, Explore amber/gold and Ready to commit
  warm taupe stay on Discovery; Committed slate, In Progress indigo and Done green stay on
  Delivery. Previously slate served Ideas while Delivery wanted slate for Committed; moving Ideas
  to plum/violet resolves that collision without inventing a separate chart palette.
- **Progress reads like its column, only lighter.** Columns, headers, chips and borders use the
  deeper accent/surface tokens; progress bars, pips, status dots and chart marks use the lighter
  segment token of the same family. On Delivery the progress bar therefore reads Committed slate
  → In Progress indigo → Done green, which users already associate with waiting work, active work
  and finished work, and each segment matches its column's hue.
- **Hue and lightness both separate the family.** Violet and indigo sit on opposite boards, amber
  is gold-warm, taupe is neutral-warm, slate is neutral-cool and green carries the clear finish.
  Stitch checked the light and dark accents under protanopia, deuteranopia and tritanopia: amber
  and green are separated by luminance and paired with indigo/violet, while taupe and slate stay
  distinct by lightness and 1px borders.
- **Status treatments stay separate from stage fills.** Rose still owns Blocked / WIP breach in
  both Discovery and Delivery, amber pill treatments carry Warning / At-Limit / Unowned, and
  emerald carries success and health readings. Those compact status shapes keep their own icons,
  labels and borders and never repaint a column's stage family. Stage identity never relies on
  colour alone: names, dashed Discovery/solid Delivery frames and the Ready to commit queue gate
  remain the non-colour cues.
- **Contrast is part of the palette.** All six light accents exceed 4.5:1 against `#ffffff`
  (`#7e22ce` 7.0:1, `#b45309` 5.0:1, `#78716c` 4.8:1, `#64748b` 4.8:1, `#4f46e5` 6.3:1, `#15803d`
  5.0:1); the dark accents stay legible over the dark card surface. `src/lib/legibility.test.ts`
  checks these pairs alongside the token values.

## Progress bars and charts

Progress bars, the Cumulative Flow diagram, the drawer's Flow split, status pips and dashboard
chart marks read `STAGE_STACK`, which resolves the six segment tokens:

| Stage | Family | Light segment | Dark segment |
| --- | --- | --- | --- |
| **Ideas / Backlog** | Plum / Soft Violet | `#a855f7` | `#c084fc` |
| **Explore** | Amber / Gold | `#f59e0b` | `#fbbf24` |
| **Ready to commit** | Warm Taupe | `#a8a29e` | `#78716c` |
| **Committed / Not started** | Calm Slate | `#94a3b8` | `#64748b` |
| **In Progress** | Confident Indigo | `#6366f1` | `#818cf8` |
| **Done** | Clear Green | `#22c55e` | `#4ade80` |
| **Neutral track** | Chart Track | `#e2e8f0` | `#334155` |
| **Gridlines** | Chart Grid | `#f1f5f9` | `#1e293b` |
| **Axis text** | Chart Axis | `#64748b` | `#94a3b8` |

The neutral track, gridlines and axis text keep the `--color-chart-{track,grid,axis}` furniture
tokens in `src/index.css` and `src/dark.css`; the six stage segment tokens are
`--color-chart-{ideas,explore,ready-to-commit,committed,in-progress,done}`. The palette is shared
by initiative progress bars, the Cumulative Flow diagram, the drawer's Flow split, status pips,
the Strategy map's objective progress and dashboard chart marks; column headers, stage chips and
the Timeline keep the same stage families at their deeper column accents.

## How the tokens map to the app

The app keeps its role-based light/dark token system, so Stitch's translucent dark fills become
solid composites over the dark ground and column washes use the Tailwind family steps that
`src/dark.css` redefines.

### Discovery columns on warm paper

| Stage | Light column surface | Light header | Light dashed border | Header ink | Accent |
| --- | --- | --- | --- | --- | --- |
| **Ideas** | `#faf5ff` | `#e9d5ff` | `#a855f7` | `#2e1065` | `#7e22ce` |
| **Explore** | `#fffbeb` | `#fde68a` | `#f59e0b` | `#451a03` | `#b45309` |
| **Ready to commit** | `#f5f5f4` | `#e7e5e4` | `#78716c` | `#292524` | `#78716c` |

The light surfaces match Stitch's surfaces. Because the warm `#f4f2ed` Discovery canvas needs a
visible frame, the header takes the 200-step tint (`#e9d5ff` Ideas, `#fde68a` Explore, `#e7e5e4`
Ready) and the dashed border uses a deeper segment/accent step (`#a855f7`, `#f59e0b`, `#78716c`).
The controls use the same 700/800/900 ink steps with 300/400 hover washes checked for AA contrast.

In the dark theme, Discovery keeps its warm-canvas family identities:

| Stage | Dark surface | Dark header | Dark border | Accent |
| --- | --- | --- | --- | --- |
| **Ideas** | `#231636` (`#2e1065/40` over `#1c1a17`) | `#3f2a6b` | `#6b21a8` | `#c084fc` |
| **Explore** | `#2c1a0f` (`#451a03/40` over `#1c1a17`) | `#78350f` | `#92400e` | `#fbbf24` |
| **Ready to commit** | `#1c1917` | `#292524` | `#57534e` | `#a8a29e` |

The Ready to commit surface uses stone-950 `#1c1917` rather than the raw `#292524/60` composite
so a dark card keeps clear separation above its column. The tokens live in `src/index.css` as
`--color-discovery-{ideas,explore,ready}-{surface,header,border}` with the dark overrides in
`src/dark.css`.

### Delivery columns

Delivery columns use the Tailwind family steps: Committed `slate` (slate-50/60 surface,
slate-300 border, slate-200 header), In Progress `indigo` (indigo-50/60, indigo-200 border and
header) and Done `green` (green-50/60, green-200 border and header). Team-board initiative
sections use the deeper `--color-initiative-{committed,inprogress,done}-{surface,header}` tokens,
which in the dark theme stay darker than the cards columns in the same families (`#0e1a2f`/`#182a48`,
`#111332`/`#1e2052`, `#061d0b`/`#00320f`). `src/dark.css` carries the dark ramps for slate,
indigo, green, violet, amber, stone and the other families the interface uses.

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
Delivery's cool slate/indigo identity. Warm taupe, amber and rose already belong to **Ready to
commit**, **Explore** and warning/blocked treatments. A saturated full-bar fill would compete with
the column headers and cards; warm parchment, a stone stripe, the mode pill and warm ink
distinguish Discovery quietly. AA contrast holds for the sub-nav ink pairs: `#44403c` on `#f7f4ec`
(9.6:1) and `#e7e2d8` on `#24211d` (11.4:1).

The warm fill is reserved for the bar's primary **Option** action, not its reading controls.
**Activity** and **Filters** keep the same quiet slate border/surface chrome and indigo active
state as **Detail**, **Connections**, **Edit layout** and **Board settings**, so the right-hand
controls read as one set on both Discovery and Delivery.

## Implementation map

The palette lives in one place in the client: `src/lib/colors.ts`.

- **Accents** use the `--color-stage-ideas`, `--color-stage-explore`,
  `--color-stage-ready-to-commit`, `--color-stage-committed`, `--color-stage-in-progress` and
  `--color-stage-done` variables, defined for the light theme in `src/index.css` and lifted for
  the dark theme in `src/dark.css`. `STAGE_COLOR`, `STAGE_ACCENT` and the Timeline's `STAGE_BAR`
  border/dot all read them.
- **Progress segments** use `--color-chart-ideas`, `--color-chart-explore`,
  `--color-chart-ready-to-commit`, `--color-chart-committed`, `--color-chart-in-progress` and
  `--color-chart-done` in `src/index.css` and `src/dark.css`, read through `STAGE_STACK`,
  `BUCKET_DOT` and `statusDot`.
- **Headers, surfaces and ink** use the Tailwind family steps in `STAGE_COLUMN` and the related
  stage maps. `src/dark.css` carries the dark ramps for every family the interface uses, including
  restored green steps for Done and the initiative-section tint tokens.
- **Stage marks** — chips, pills, header dots, progress pips and chart marks — read the same
  families through `stageChip`, `STAGE_PILL`, `STAGE_DOT`, `BUCKET_DOT` and `STAGE_STACK`.
- **Discovery chrome** reads `--color-discovery-bar*` tokens defined in `src/index.css` and
  `src/dark.css`; the warm canvas and dot grid use `--color-discovery-ground` and
  `--color-discovery-dot`.
- **Contrast** is checked in `src/lib/legibility.test.ts`; the stage accent vars, segment tokens,
  Discovery column tokens and dark ramps are covered there alongside the contrast floor.
