# Proposal

## Why

The column properties popover stacked WIP limit and Kind, making the dialog taller than needed.
The kind options also carried descriptions that verbose dropdown entries did not require.

## What Changes

- Place WIP limit and Kind on one row in the lane settings popover when both are offered.
- Label the kind options simply **Active** and **Queue**, with no extra description text.
- Update browser coverage, guides, AGENTS.md and the board-model spec.

Out of scope: field values, save behavior, other fields and lane kind semantics.

## Capabilities

### Modified Capabilities

- `board-model`: Column properties pairs WIP limit with Kind and uses plain kind option names.
