# Proposal

## Why

The lane info icon was tiny — a 12px glyph at 80% white on an over-limit column's solid rose
header — so the control was easy to miss on exactly the lanes that carry the most to explain.

## What Changes

- Every lane's info glyph grows from 12px to 15px with a 2.25 stroke.
- On an over-limit header the glyph is full white with a stronger hover wash, so it reads clearly on
  the rose ground; its 24px hit target is unchanged.
- The existing **Lane info** tooltip and its policy and exit-criteria sections are unchanged.

## Capabilities

### Modified Capabilities

- `board-model`: the lane info glyph is larger and in full white on an over-limit header.

## Impact

- `src/components/LaneSettings.tsx`
- `e2e/design.spec.ts`, `e2e/wip.spec.ts`
- `AGENTS.md`, `openspec/specs/board-model/spec.md`
