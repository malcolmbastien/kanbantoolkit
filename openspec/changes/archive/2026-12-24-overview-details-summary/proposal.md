# Proposal

## Why

The card drawer's Overview opens with a large properties form: status and column, priority, type
or kind, parent, people, tags, target dates, due date, external link and the record. Most of that
repeats facts already visible on the card face, while Description, Sub-tasks, Exit criteria and
Files begin below the fold. People open the drawer to read and work with the card's content, not
to scroll past a second copy of its face.

## What Changes

- Overview opens with a compact, structured **Details** summary at the top, collapsed by default.
- The summary shows the facts that are set, grouped for scanning: **Status & column**, **Priority**,
  **Parent**, **People**, and — when present — **Tags**, **Target window**, **Due**, **External
  link** and **Created by**. Empty optional fields are omitted from the summary.
- A single **Expand** / **Collapse** control reveals the existing full properties grid in place.
  Its width stays constant across both labels.
- Description, Sub-tasks, Exit criteria and Files follow immediately below the summary.
- Warnings and the blocked call-out keep their existing places above the summary.

Out of scope: changing the fields themselves, their validation, the warning summary, the other
drawer tabs, or moving fields to another tab.

## Capabilities

### Modified Capabilities

- `board-model`: Overview opens with the structured, collapsed Details summary and expands to the
  existing properties fields.
- `initiative-hierarchy`: the Parent selector remains in Overview, revealed by the Details
  expansion.
