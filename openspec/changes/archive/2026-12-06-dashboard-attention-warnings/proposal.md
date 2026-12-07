# Proposal

## Why

The filter tile was called **All initiatives**, which read as “every initiative needs attention” even though healthy initiatives exist. What the band actually offers is every initiative **that carries a warning**; the full Initiatives table is still the place for the others.

## What Changes

- Rename the coordination-band tile to **All warnings** and count the initiatives with any attention signal.
- The band starts with no filter: the Initiatives table shows every initiative.
- Choosing **All warnings** narrows the table to initiatives with at least one signal; toggling it off, or **Clear filter**, returns to every initiative.
- Keep the individual signal filters and the `N of M initiatives` summary.
- Team boards keep **All issues** as their default review list of cards.

Out of scope: changing any attention or health rule, changing the default table population, and adding a saved filter.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `dashboard-health`: the name and behaviour of the coordination board's all-warnings filter.

## Impact

- `src/components/ManagementDashboard.tsx`
- `e2e/dashboard.spec.ts`
- `docs/warnings.md`, `openspec/specs/dashboard-health/spec.md`
