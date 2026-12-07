# Proposal

## Why

A program manager needs insight into the initiatives of the boards the program depends on, not a note saying their cards live elsewhere. And every initiative row used to wear the generic **Initiative** type, which hid the board's own Kind and made tracked and linked work read alike.

## What Changes

- Replace the coordination note with **Linked work** on a program dashboard: one card per linked board, showing its initiatives' derived status distribution, how many are open, and how many need attention. Choosing a card opens that board.
- Show an initiative's own **Kind** where its board defines one, in both the tracked Initiatives table and the linked Needs attention list. Do not repeat the generic **Initiative** type; no Kind means no badge, and the section plus the board name distinguish tracked from linked work.
- A portfolio dashboard no longer shows a cards-flow note.
- Team dashboards are unchanged.

Out of scope: aggregating linked cards, changing the Kind model, or adding a saved linked-work view.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `dashboard-health`: the program dashboard's linked-work summary and the Kind an initiative row carries.

## Impact

- `src/components/ManagementDashboard.tsx`
- `e2e/dashboard.spec.ts`
- `docs/board-types.md`, `docs/warnings.md`
- `openspec/specs/dashboard-health/spec.md`
