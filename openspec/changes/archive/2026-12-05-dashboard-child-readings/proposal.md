# Proposal

## Why

The dashboard's initiative column repeats each child's stage as pips. The same reading is already in **Work progress** and the issues are in **Health**, so the pips make the column busier without adding a fact. Separately, an initiative can say “1 card below is still in Backlog while this initiative is committed”, but opening the named card does not show that warning: the card's own rules cannot see its parent's commitment.

## What Changes

- Remove the child card pips from the dashboard's initiative column. Keep the initiative identity and the child initiative count.
- Make a health reason that names particular cards name them in its explanation.
- When an initiative's health reading names a card, show the same reason on that card's panel under **From the parent initiative**, naming the initiative and linking to it.
- Do not repeat a parent rule the card already carries itself (blocked, waiting, late start, unowned).
- Use the nearest ancestor that raises each rule, so one card does not repeat the same warning from every committed initiative above it.

Out of scope: changing any health rule, changing the board's initiative card pips, or adding a new attention tile.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `dashboard-health`: what the initiative column carries, and how a parent’s reason reaches the named card.

## Impact

- `src/components/ManagementDashboard.tsx`
- `src/components/ItemPanel.tsx`
- `e2e/dashboard.spec.ts`
- `docs/warnings.md`, `openspec/specs/dashboard-health/spec.md`
