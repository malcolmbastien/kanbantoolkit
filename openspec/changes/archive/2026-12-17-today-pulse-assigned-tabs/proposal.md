# Proposal

## Why

The top pulse counted assigned and watched work while the My work tabs and lists only held assigned
work, so Overdue could say 4 above a tab that said 2. Filtering from a pulse card also replaced the
My work tab bar, making the tab row disappear while a filter was active.

## What Changes

- Scope the four pulse counts to the same assigned My work entries the tabs list, so a pulse count
  and its matching tab or filtered list cannot disagree.
- Keep the My work tabs visible while a pulse filter is active; choosing a tab clears the pulse
  filter and selects that tab.
- Update tests and docs for the aligned counts and persistent tabs.

## Capabilities

### Modified Capabilities

- `workspace-today`: pulse counts and pulse filters use assigned My work and keep the tab bar.

## Impact

- `src/domain/today.ts`, `src/components/TodayView.tsx`, tests and docs/specs.
