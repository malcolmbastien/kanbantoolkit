# Proposal

## Why

Delivery's top-bar icon was the three-column Kanban glyph, which describes the board artifact
rather than the delivery view and does not pair clearly with Discovery's lightbulb. A rocket
signals shipping and carries through to Delivery's toggle and view controls.

## What Changes

- Use Lucide's `Rocket` glyph for the Delivery view in `boardViews`, replacing `Kanban`.
- Keep Discovery on `Lightbulb` and all view behaviour unchanged.

Out of scope: changing any other view icon, labels, routes or view behaviour.

## Capabilities

### Modified Capabilities

- `discovery-flow`: the Delivery view uses a rocket glyph in the board navigation.

## Impact

- `src/components/boardViews.ts`
- `src/lib/discoveryViews.test.ts`, `e2e/topbar.spec.ts`
- `docs/using.md`
