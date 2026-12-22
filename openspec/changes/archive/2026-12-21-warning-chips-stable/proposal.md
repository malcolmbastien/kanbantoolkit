# Proposal

## Why

- Expanding an initiative warning could make the drawer start scrolling; the scrollbar then
  narrowed the content and rewrapped the warning chips, shifting the layout.
- A second row of chips because of that narrow width made the warning section jump in height.

## What Changes

- Keep initiative warning chips on one non-wrapping row, compacting their horizontal padding and
  scrolling the strip sideways if the labels ever outgrow the drawer.
- Reserve a stable scrollbar gutter on the drawer's scrolling body and short-screen panel, so a
  scrollbar appearing never changes the content width or chip positions.

Out of scope: warning labels and rules, opening a warning's details, and the card warning list.

## Capabilities

### Modified Capabilities

- `card-alerts`: initiative warning chips stay on one row without layout shift.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/initiative.spec.ts`
- `docs/warnings.md`, `AGENTS.md`
