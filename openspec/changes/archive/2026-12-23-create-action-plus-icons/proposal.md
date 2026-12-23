# Proposal

## Why

- The secondary bar's create actions used a bare plus for **Card** and only a lightbulb for
  **Initiative**, so neither clearly said that it adds that kind of work.
- Both create actions should show a plus combined with what is being created.

## What Changes

- Pair a small plus badge with a card-note glyph in the **Card** create button.
- Pair a small plus badge with the lightbulb glyph in the **Initiative** create button.
- Keep the visible words, accessible names, button heights and the plus badge cut-out on each
  button's own ground.

Out of scope: lane footer controls, phone New sheet icons and other toolbar actions.

## Capabilities

### Modified Capabilities

- `board-model`: the secondary bar's create actions pair a plus with their subject glyph.

## Impact

- `src/components/BoardActions.tsx`, `e2e/topbar.spec.ts`
- `AGENTS.md`, `docs/reading-a-board.md`, `docs/using.md`
