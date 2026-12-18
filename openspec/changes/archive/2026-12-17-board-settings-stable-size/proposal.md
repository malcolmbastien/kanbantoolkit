# Proposal

## Why

The Board settings modal resized to whichever tab was open, so its corners and tabs moved as a
person switched sections. Its Cards tab also carried both card types and initiative kinds, making
one long list where two smaller sections belonged.

## What Changes

- Board settings uses a fixed width and height (capped by the viewport) on every tab; a tab whose
  content is taller scrolls inside the modal, so switching tabs never moves the window.
- Team and program boards get separate **Cards** and **Initiatives** tabs: Cards keeps card types
  and the default card type, while Initiatives owns this board's initiative kinds and their
  creation form.
- Tabs stay **General**, **Cards**, **Initiatives**, **Tags** and, for aggregating boards,
  **Boards**; a portfolio still offers only **General** and **Boards**.

## Capabilities

### Modified Capabilities

- `board-model`: Board settings keeps a stable size across tabs and splits card types from
  initiative kinds.

## Impact

- `src/components/BoardSettings.tsx`, `src/components/TopBar.tsx`
- `e2e/design.spec.ts`, `e2e/settings.spec.ts`, `e2e/phone/views.spec.ts`
- `docs/using.md`, `AGENTS.md`, `openspec/specs/board-model/spec.md`
