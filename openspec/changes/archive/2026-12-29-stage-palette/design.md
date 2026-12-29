# Design

## Context

Stage colours are centralised in `src/lib/colors.ts`: `STAGE_COLOR`/`STAGE_ACCENT`/`STAGE_STACK`
drive accents and chart bands, `STAGE_BAR` drives the Timeline lens, `STAGE_COLUMN` drives board
columns and initiatives, and `stageChip`/`STAGE_PILL`/`STAGE_DOT`/`BUCKET_DOT` cover pills and
marks. Dark mode redefines Tailwind colour steps in `src/dark.css` rather than using `dark:`
variants.

## Goals / Non-Goals

**Goals:**

- Give each of the six stages a distinct hue family with strong lightness separation.
- Keep the palette legible and distinct in both themes and at small dot/chip sizes.
- Keep reserved warning, blocked and crowded semantics separate.
- Preserve one source of truth and the existing stage surface patterns.

**Non-Goals:**

- Changing card type, tag, priority or warning colours.
- Changing layout, sizes or contrast rules.
- Changing what any stage means or derives.

## Decisions

- **Adopt Stitch's six families.** Slate (Ideas), Yellow (Explore), Fuchsia (Ready to commit),
  Blue (Committed), Orange (In Progress) and Emerald (Done). No two columns share a green/teal or
  blue/purple family; gold and fuchsia are light, emerald and slate mid, blue and terracotta dark.
- **Keep accents theme-aware.** Add `--color-stage-*` variables in `src/index.css` and
  `src/dark.css` so inline accent styles and Timeline borders/dots follow the theme without a
  script re-render.
- **Use Tailwind step families for surfaces and ink.** `STAGE_COLUMN` uses yellow/fuchsia/blue/
  orange/emerald/slate steps; add the missing fuchsia and orange dark ramps, and move the
  In Progress initiative tint tokens to orange. Legacy stages alias the matching new families.
- **Keep non-colour cues and reserved semantics.** Names, dashed Discovery frames, solid Delivery
  frames, the Ready to commit queue gate and icons/labels keep meaning independent of hue; rose,
  amber and violet keep their warning and crowded meanings.
- **Save the recommendation as a guide.** `docs/stage-colour-style-guide.md` records Stitch's
  table, rationale, reserved semantics and implementation map.

## Risks / Trade-offs

- Explore's yellow-gold sits near warning amber and In Progress terracotta sits near blocked rose
  in hue; stage headers and named chips keep them distinct, and warnings keep their icons and
  labels.
- Dark format tokens for fuchsia and orange follow the app's existing dark ramp convention rather
  than copying Stitch's dark hexes verbatim; the style guide records the recommended dark tokens.
- The six accents are distinct under CVD simulation, but six hues are never perfectly separable by
  colour alone; stage names and non-colour cues must stay.
