# Proposal

## Why

- The folded blocked accent on Compact rows was still close to the rose-50 row wash, so it did not
  stand out strongly enough for a state that outranks the card type.

## What Changes

- Strengthen only the Compact blocked accent: rose-200 slice, rose-300 divider, 4px solid-rose-700
  cap and a 14px rose-800 Ban glyph with a 2.25 stroke.
- Keep the Compact title width, accessible reading, type/kind accent for unblocked rows, and the
  Full, Summary and Mini treatments unchanged.

Out of scope: the rest of the blocked card surface, header and other detail levels.

## Capabilities

### Modified Capabilities

- `board-model`: the Compact blocked accent uses stronger rose tokens.

## Impact

- `src/components/CardParts.tsx`, `src/components/Card.test.ts`, `e2e/detail.spec.ts`
- `AGENTS.md`, `docs/reading-a-board.md`
