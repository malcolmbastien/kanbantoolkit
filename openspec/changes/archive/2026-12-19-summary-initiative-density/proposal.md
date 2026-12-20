# Proposal

## Why

At Summary detail an initiative card drew a header row whose left side was empty (it has no type
chip), then a title row, then a right-aligned percentage row above the progress bar. The extra
rows left noticeable unused space and made the card look taller than its reading, especially beside
ordinary card Summaries.

## What Changes

- On Summary initiative cards, the title shares its row with the top-right marks (warning,
  connections, priority, blocked), removing the empty header row.
- The percentage sits beside the progress bar on one line instead of on its own right-aligned row.
- Regular card Summaries keep their type-chip header, title and footer unchanged.

## Capabilities

### Modified Capabilities

- `board-model`: Summary initiative cards use a compact title/marks row and an inline percentage
  beside the progress bar.

## Impact

- `src/components/Card.tsx`
- `src/components/Card.test.ts`, `e2e/detail.spec.ts`
- `docs/reading-a-board.md`, `AGENTS.md`
