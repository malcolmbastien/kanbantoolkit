# Proposal

## Why

When the Overview Details card expanded, the read-only summary grid stayed above the editable
fields, repeating Parent, People, Tags, Target window, Due and the other facts. A person had to
notice the same value twice and scroll past the summary to reach the field they wanted to edit.

## What Changes

- Expanding Details replaces the read-only summary facts with the editable properties fields in
  place beneath the Details header.
- Collapsing returns the structured summary grid; the fields are hidden again.
- The Details header and constant-width Expand/Collapse toggle stay in place.

Out of scope: turning the summary cells into editable popovers, changing the fields themselves,
or moving warnings or the content sections.

## Capabilities

### Modified Capabilities

- `board-model`: Overview's expanded Details shows only the editable fields, not the read-only
  summary above them.
