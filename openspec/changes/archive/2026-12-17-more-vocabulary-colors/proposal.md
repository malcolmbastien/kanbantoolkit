# Proposal

## Why

The shared swatch panel offered twelve presets, leaving obvious standard hues — red, yellow,
green, blue, purple and fuchsia — out of reach of the picker even though every vocabulary colour
shares it.

## What Changes

- Add six named presets to the shared vocabulary palette: Red, Yellow, Green, Blue, Purple and
  Fuchsia, bringing the picker to eighteen options over three rows.
- The same picker serves workflow header marks, card types, initiative kinds and tags, so all four
  surfaces gain the options together; new entries still start from the first unused preset.
- Size the fixed swatch panel from its grid so the three rows stay inside the window.

## Capabilities

### Modified Capabilities

- `board-model`: workflow marks, card types, initiative kinds and tags choose from the expanded
  eighteen-colour named preset palette.

## Impact

- `src/lib/colors.ts`, `src/components/ColorSwatches.tsx`
- `src/lib/colors.test.ts`, `e2e/design.spec.ts`, `e2e/flows.spec.ts`
- `docs/using.md`, `AGENTS.md`, `openspec/specs/board-model/spec.md`
