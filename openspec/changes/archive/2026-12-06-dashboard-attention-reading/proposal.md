# Proposal

## Why

The same condition is called **still** in an initiative's health reason and **Stale** in the dashboard's attention band. And on a program or portfolio board the attention population is the same set of initiatives the Initiatives table already lists, so the dashboard repeats those initiatives in a second table with a partly different set of warnings. Two lists of the same rows make the reader reconcile two answers.

## What Changes

- Standardize the staleness word on **Stale**: an initiative health reason reads `Stale 54d`, the attention tile and card signal read `Stale`. A plain age chip may still say how long a card has been in its lane; it is an age, not a second name for the condition.
- On a coordination board, make the **Needs attention** band the filter for the Initiatives table instead of listing the same initiatives again:
  - the band sits above the Initiatives table;
  - choosing a tile narrows the table by that attention signal;
  - **All initiatives** clears the filter;
  - the summary reports `N of M initiatives`;
  - the separate review table is not rendered.
- On a team board the band stays a separate review list of cards, which is a different population from the initiative table.

Out of scope: changing the staleness threshold or any attention/health rule, and changing the card face's age chip.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `dashboard-health`: the one word for staleness, and how a coordination board's attention band relates to the initiative table.

## Impact

- `src/domain/health.ts`, `src/domain/health.test.ts`
- `src/components/ManagementDashboard.tsx`
- `e2e/dashboard.spec.ts`
- `docs/warnings.md`, `openspec/specs/dashboard-health/spec.md`
