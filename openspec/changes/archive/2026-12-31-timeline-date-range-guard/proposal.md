# Proposal

## Why

A date field accepted extreme years such as `9999-12-31`: they are technically real calendar days,
so the item saved them, and the Timeline then tried to draw millions of days and froze. Reloading
the same timeline hit the stored value and froze again.

## What Changes

- Limit accepted planning dates to 1900-01-01 through 2100-12-31 in model, store, server and API.
- Treat stored out-of-range or malformed dates as undated in the Timeline and its derived windows,
  so legacy bad values cannot freeze the view and can be corrected from the undated row.
- Show a clear range reason when a timeline date is refused.

## Capabilities

### Modified Capabilities

- `board-model`: item date fields accept only real supported day range.
- `timeline`: stored out-of-range dates are ignored rather than freezing the axis.

## Out of Scope

- Changing real-date validation for `2026-02-30` (still refused) or the timeline scale/axis design.
