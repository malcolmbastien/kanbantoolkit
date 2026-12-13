# Proposal

## Why

A due date before the target plan is already named in the frozen row and ringed on the due marker, but both readings are small. On a chart read at a glance, a card whose promise undercuts its plan looks like every other card until the reader stops on its row. The bar itself should carry the warning.

## What Changes

- Give a span bar the warning accent when its due date falls before the target end (or before the only target date when there is no end).
- Give a target milestone the same accent when it carries a due date before that target.
- Read the frozen row's date line in the warning tone, beside the existing **due before target** words.
- Name **due before target** in the block's tooltip and accessible label.
- Keep the existing amber ring on the due marker; the accent is in addition to it, not a replacement.

Out of scope: changing when a promise is early, changing the due marker, changing a bar's stage colour, or adding a warning to a due-only item.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `timeline`: the "A due date before the target is called out" requirement gains the bar accent and the date line's tone.

## Impact

- `src/components/TimelineView.tsx`
- `e2e/timeline.spec.ts`
- `docs/using.md`
- `openspec/specs/timeline/spec.md`
