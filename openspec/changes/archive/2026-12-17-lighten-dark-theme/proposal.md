# Proposal

## Why

In the dark theme the card surface is nearly as dark as the tinted columns behind it, so cards and
columns blend together. The whole dark theme reads slightly too black as well.

## What Changes

- Lift the dark theme's ground, surface, neutral and tint steps a little, with a larger lift on the
  card surface so cards stand clearly above the columns they sit in.
- Keep the existing dark hierarchy — ground below columns, columns below cards — and keep all
  text, chips and signal colours above the existing contrast floor.

## Capabilities

### Modified Capabilities

- `appearance`: the dark theme's surfaces are lighter and cards stand apart from their columns.

## Impact

- `src/dark.css`, `src/index.css`, `src/lib/colors.ts`, `src/lib/legibility.test.ts`,
  `e2e/theme.spec.ts`
