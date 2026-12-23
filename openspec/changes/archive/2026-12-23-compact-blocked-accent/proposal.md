# Proposal

## Why

- Blocked Compact rows still spent horizontal space on a separate **BLOCKED** pill and kept a
  type-coloured accent, leaving almost no room for the card title.
- Blockage takes priority over the type of work, so the left accent itself should carry it.

## What Changes

- On a blocked Compact row, replace the type/kind accent with a blocked accent: a rose-100 slice,
  a 4px solid-rose cap and a 14px rose-700 Ban glyph.
- Remove the separate Blocked pill from Compact rows; the rose-50 surface, rose accent and icon
  show the state, while the accessible name and hover reading still carry Blocked, its reason and
  the type/kind name.
- Leave unblocked Compact type/kind accents and Mini tiles unchanged.

Out of scope: Full, Summary and Mini layouts; the server model and actions.

## Capabilities

### Modified Capabilities

- `board-model`: a blocked Compact row's left accent becomes the blocked mark ahead of its type.
- `card-alerts`: Compact rows fold the blocked mark into the left accent and drop the separate pill.

## Impact

- `src/components/Card.tsx`, `src/components/CardParts.tsx`, `src/components/Card.test.ts`
- `e2e/detail.spec.ts`
- `AGENTS.md`, `docs/reading-a-board.md`
