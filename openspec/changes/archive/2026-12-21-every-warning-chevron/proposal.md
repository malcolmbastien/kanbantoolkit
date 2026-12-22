# Proposal

## Why

- A warning chip only drew its expand chevron when the rule named cards to act on. Overdue and
  other own warnings still opened a reason when pressed, so the missing chevron made them look
  unexpandable and inconsistent with their neighbours.

## What Changes

- Every initiative warning chip draws the expand chevron and reports its expanded state.
- Pressing a warning opens its reason; a rule that names cards still lists them beneath it.

Out of scope: warning rules, labels, tones, chip ordering and cards' own warning list.

## Capabilities

### Modified Capabilities

- `card-alerts`: every initiative warning chip shows its expand chevron and opens its reason.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/initiative.spec.ts`
- `docs/warnings.md`, `AGENTS.md`
