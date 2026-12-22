# Proposal

## Why

- An Overdue warning reason began "Its due date…", which read like a remark about some other
  card rather than the item the reader has open.

## What Changes

- Say "This initiative's due date (date) has passed" for an initiative and "This card's due
  date (date) has passed" for a card in every Overdue warning reason: drawer, dashboard health
  and attention lists, and My work signals.
- Keep the date and the Overdue label unchanged.

Out of scope: other warning wording, chip labels, due-date derivation and blocking rules.

## Capabilities

### Modified Capabilities

- `card-alerts`: an Overdue warning names the card or initiative it describes.

## Impact

- `src/domain/health.ts`, `src/domain/attention.ts`, `src/components/TodayView.tsx`
- `src/domain/health.test.ts`, `src/domain/attention.test.ts`, `e2e/initiative.spec.ts`
- `docs/warnings.md`
