# Proposal

## Why

- The drawer title sat in a single-line input, so a title wider than the row was cut off and
  scrolled out of sight once the header gave Mark blocked space beside it.

## What Changes

- Make the drawer title a wrapping field that grows to fit every line and never clips or scrolls
  sideways.
- Keep Mark blocked aligned with the top of a wrapped title, and strip line breaks from typed or
  pasted title text so wrapping stays a layout fact rather than a newline in the title.

Out of scope: the title on the card face, the Overview fields below the header, and title length
limits.

## Capabilities

### Modified Capabilities

- `board-model`: the drawer title wraps and grows within the drawer header.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/drawer.spec.ts`
- `docs/using.md`, `docs/reading-a-board.md`, `AGENTS.md`
