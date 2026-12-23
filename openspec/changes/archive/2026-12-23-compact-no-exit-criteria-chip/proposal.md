# Proposal

## Why

- At Compact detail the exit-criteria chip took space from the title and added a count the level
  does not need for scanning where work sits and what is warning.
- Compact and Mini should keep their rows focused on location, state and warnings.

## What Changes

- Hide the exit-criteria chip from Compact card rows.
- Keep the ticked/total counts in the Compact accessible name and hover/focus reading, and keep the
  `data-card-exit-criteria` state attribute for the move gate.
- Leave Summary's chip, Full's checklist and Mini's marker-free reading unchanged.

Out of scope: move gating, Summary/Full surfaces, and hover/focus content.

## Capabilities

### Modified Capabilities

- `card-alerts`: Compact rows no longer draw an exit-criteria chip.
- `board-model`: Compact joins Mini in keeping exit-criteria counts in its reading only.

## Impact

- `src/components/Card.tsx`, `src/components/CardParts.tsx`
- `src/components/Card.test.ts`, `e2e/exit-criteria.spec.ts`
- `AGENTS.md`, `docs/reading-a-board.md`, `docs/using.md`
