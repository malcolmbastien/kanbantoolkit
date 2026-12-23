# Proposal

## Why

- A blocked card's Compact/Mini hover reading only mentioned Blocked as a small bullet under
  "Why it is marked", which did not make the blockage clear and buried the recorded reason.
- The popup should echo the card's rose blocked treatment and give the blocker its own callout.

## What Changes

- Frame a blocked card's hover reading with a rose-300 border.
- Show a dedicated rose-100 Blocked callout with a rose-200 border under the title, including the
  recorded blocker reason when present and no empty reason line when absent.
- Keep other findings in **Why it is marked** without repeating Blocked; accessible names and hover
  readings remain unchanged in the facts they carry.

Out of scope: the card rows themselves, Full and Summary faces, and the item drawer.

## Capabilities

### Modified Capabilities

- `card-alerts`: a blocked card's Compact/Mini hover reading gives Blocked its own callout and
  recorded reason.

## Impact

- `src/components/Card.tsx`
- `e2e/detail.spec.ts`
- `AGENTS.md`, `docs/reading-a-board.md`
