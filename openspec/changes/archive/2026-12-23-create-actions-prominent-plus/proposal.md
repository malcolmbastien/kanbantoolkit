# Proposal

## Why

- A lightbulb is not an obvious symbol for an initiative, and pairing glyphs with a small plus badge
  made the add cue smaller than it needed to be.
- The visible words already name what is being added, so a prominent plus can be the shared add cue.

## What Changes

- Lead both **Card** and **Initiative** create actions with a `14px` plus at a `2.5` stroke.
- Remove the card-note and lightbulb glyphs from those buttons; keep their visible words, accessible
  names, heights and workflow chooser unchanged.

Out of scope: lane footer controls, phone New sheet icons and other toolbar actions.

## Capabilities

### Modified Capabilities

- `board-model`: the secondary bar's create actions lead with a prominent plus, not subject glyphs.

## Impact

- `src/components/BoardActions.tsx`, `e2e/topbar.spec.ts`
- `AGENTS.md`, `docs/reading-a-board.md`, `docs/using.md`
