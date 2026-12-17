# Proposal

## Why

The appearance control sat between **Edit layout** and **Board settings** in the wide top bar. That
split the board's own controls and put the appearance button to the left of where a person looks
for board settings and its neighbours.

## What Changes

- On the wide top bar, the appearance button moves immediately to the right of **Board settings**.
- Where **Board settings** is not offered — workspace home, edit mode, a viewer, or another view —
  the appearance button keeps its place among the bar's right-hand actions.
- The narrow bar's **More** menu and the command palette keep their existing entries and order.

## Capabilities

### Modified Capabilities

- `appearance`: the wide top bar's appearance control sits to the right of **Board settings**.

## Impact

- `src/components/TopBar.tsx`
- `e2e/theme.spec.ts`
- `docs/using.md`, `openspec/specs/appearance/spec.md`
