# Design

## Context

Discovery columns use shared stage tokens in `src/lib/colors.ts`. Previously Ideas, Explore and
Ready to commit used 50-step surfaces at 60% over the warm paper canvas and 200-step headers and
borders, making them nearly vanish into `#f4f2ed`. Delivery's columns sit on `#e9eef5` and need no
change.

## Goals / Non-Goals

**Goals:**

- Make the three light Discovery columns clearly present on warm paper.
- Keep the six hue families, stage accents and white card pop unchanged.
- Keep dark Discovery columns at their previous values.

**Non-Goals:**

- Changing Delivery columns.
- Changing card fills, typography or warnings.
- Changing the Discovery sub-nav or canvas tokens.

## Decisions

- **Add discovery column role tokens.** `--color-discovery-{ideas,explore,ready}-{surface,header,border}`
  carry Stitch's exact light values in `src/index.css`; `src/dark.css` overrides them with the
  previous dark blended values so dark stays unchanged.
- **Use 300-step headers and 400/500-step borders.** Stitch's recommendation gives clear column
  edges without changing accents or filling bodies so heavily that white cards lose their pop.
- **Darken header controls where needed.** On the darker yellow/fuchsia headers, fold/info ink
  uses 900/800 steps and 400-step hover washes, clearing AA and staying visible.

## Risks / Trade-offs

- Discovery columns differ slightly in tint depth from Delivery columns; that is intentional
  because their ground is warm paper rather than cool slate.
- The absolute dark surface overrides match the previous blend over the current dark discovery
  ground; if that ground changes again, dark surfaces should be retuned with it.
