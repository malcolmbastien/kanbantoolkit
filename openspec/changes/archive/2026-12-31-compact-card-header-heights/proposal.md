# Proposal

## Why

The Full and Summary card header strips still look slightly taller than needed. Reducing their
height tightens the card face without changing the type font, icons or badges.

## What Changes

- Shrink the Full card header strip from 26px to 24px and the Summary strip from 24px to 22px.
- Keep the 3px cap, 15px type icon, label typography and status/priority badge dimensions
  unchanged.

## Capabilities

### Modified Capabilities

- `board-model`: the Full and Summary card header strip heights are tighter.

## Impact

- `src/components/CardParts.tsx`, card browser test, docs and `AGENTS.md`.
