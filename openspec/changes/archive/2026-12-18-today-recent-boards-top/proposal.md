# Proposal

## Why

Recent boards sat at the bottom of Today beside watched updates. Once My work has assigned items,
the tables above grow and push Recent boards off-screen, even though a quick return to a recent
board is one of the first things a person reaches for.

## What Changes

- Move the **Recent boards** panel to the top of Today, directly under the Today header and before
  **My work**.
- Keep the same recent entries, count, open action and empty-state sentence; lay the entries in a
  compact responsive grid so the panel stays short when it leads the view.
- The bottom row holds **Watched cards** and **Watched updates**.

## Capabilities

### Modified Capabilities

- `workspace-today`: Recent boards leads Today above My work instead of sitting at the bottom.

## Impact

- `src/components/TodayView.tsx`
- `e2e/today.spec.ts`, `docs/using.md`
- `openspec/specs/workspace-today/spec.md`
