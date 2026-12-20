# Proposal

## Why

An empty stage in the external dependencies workflow drew the sentence “Nothing waiting here.” The
empty column already says that through its header count and blank body, so the placeholder was
visual noise.

## What Changes

- Empty dependency stages draw no placeholder sentence.

## Capabilities

### Modified Capabilities

- `dependencies`: empty dependency stages remain visually empty.

## Impact

- `src/components/BoundaryWorkflow.tsx`
- `e2e/boundary.spec.ts`
