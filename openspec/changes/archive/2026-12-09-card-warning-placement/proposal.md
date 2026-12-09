# Proposal

## Why

Warning badges sit below the parent line on a Full card, separated from the Blocked badge that already owns the top-right corner. A reader scanning a column has to visit two places for the card's loudest facts, and a blocked card can carry both at once.

## What Changes

- Move a Full team card's warning badges into the top-right header, in the slot Blocked uses: Late start, Unowned and a rolled-up blocked-below pill.
- Do not draw aggregate health-flag badges on a Full initiative card. Its child pips already carry each child's blocked/warning marker, so several flags cannot crowd the title; the initiative's own late start remains its single top-right warning.
- When the card itself is blocked, show only the **Blocked** badge; suppress warning badges at Full detail, the warning triangle at Summary detail, and the warning marker at Mini detail.
- Keep the blocker-reason box in the card body, and keep every warning's reason available in its title, pip preview, hover reading and drawer.
- Do not change which facts raise a warning, their words, or their tones.

Out of scope: moving due/age chips in the footer, changing the dependency count, and changing pip previews.

## Capabilities

### New Capabilities

- `card-alerts`: where a card shows blocked and warning state at each detail level.

### Modified Capabilities

_None._

## Impact

- `src/components/Card.tsx`
- `e2e/card.spec.ts`, `e2e/detail.spec.ts`, `e2e/initiative.spec.ts`
- `docs/warnings.md`, `docs/reading-a-board.md`, `docs/specs.md`
- `openspec/specs/card-alerts/spec.md`
