# Proposal

## Why

A tag without an icon reserved a blank icon-width slot before its name in drawer overview summary
tags, the Tags field and search results, making the chip start with unexplained empty space.

## What Changes

- Stop reserving an icon slot for tags without an icon in drawer summary tags, drawer Tags chips
  and search result tags. Tags with an icon keep drawing it; tags without one start at the chip's
  normal padding.

Out of scope: changing tag picker/filter marks, tag colours or tag management.

## Capabilities

### Modified Capabilities

- `board-model`: a tag without an icon draws nothing and reserves no blank slot before its name.

## Impact

- `src/components/ItemPanel.tsx`, `src/components/BoardSearchView.tsx`
- `e2e/drawer.spec.ts`
