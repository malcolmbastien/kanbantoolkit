# Proposal

## Why

The Cycle time section places **Stage cycle time** (always two stage rows) beside **Cycle time
distribution**, whose always-visible bucket table makes it much taller. The equal-height grid then
stretches the Stage cycle time card, leaving a large blank area under its two rows.

## What Changes

- Give **Stage cycle time** a shared day axis and an overall cycle-time footer anchored at the
  bottom of the card, and present stage rows with a compact track, median dot and p85 tick.
- Move the histogram's explanatory sentence and bucket table behind a compact **Details** disclosure
  so **Cycle time distribution** stays compact beside it; both panels still share one row height.
- Keep the Info control and all existing reading values, markers, selectors and accessibility.

## Capabilities

### Modified Capabilities

- `metrics`: Stage cycle time and Cycle time distribution share a balanced row with on-demand
  bucket details.

## Out of Scope

- Changing what stage cycle time or the histogram measures, its sample rules or markers.
- Other Flow panels; their paired rows already balance.
