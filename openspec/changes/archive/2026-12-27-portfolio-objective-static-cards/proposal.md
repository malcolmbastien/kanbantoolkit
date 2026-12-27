# Proposal

## Why

The focused objective detail showed description and key results as plain stacked prose, so the
two reads did not use the card space well and long descriptions had no collapse affordance.

## What Changes

- Show the description and key results as separate cards: side by side when both exist, full width
  when only one exists, and omitted when neither does.
- Description cards clamp long text to three lines with a **Show more**/**Show less** toggle.
- Key results cards show `Key results (N)`, the period target label (`Q4 targets`), and one tile
  per statement with an icon and a badge for a trailing percentage or percentage-point target.
- Target parsing is presentational only; key results remain statements with no stored value.

Out of scope: changing key result storage, editing controls or objective scoring.
