# Proposal

## Why

A program board currently links whole boards, and every linked band shows only that board's
initiatives flow. Team boards now carry several cards workflows, so a program that wants to see
team cards on its own surface has no way to link those workflows, and a program link cannot choose
between a team's initiatives flow and one of its card flows.

## What Changes

- A program board links specific **workflows** — a team's initiatives flow or any of its cards
  flows, and a coordination board's initiatives flow — instead of linking a whole board.
- Each link is its own band on the program board: initiatives bands keep the existing summary,
  while a linked cards flow draws its read-only lanes and cards.
- The link picker lists candidate workflows by board and workflow name, and the Boards settings
  tab toggles the same workflow links.
- A board may link several workflows from the same board, never the same workflow twice; the
  aggregation graph stays acyclic. Removing a board or a linked flow removes its links.
- Existing links to a board migrate to that board's initiatives flow.

Out of scope: changing portfolio strategy maps, program dashboard initiative counts, or making a
linked cards flow editable from the program board.

## Capabilities

### Modified Capabilities

- `board-model`: program-board links target workflows, draw read-only workflow bands, and are
  managed by workflow in the link picker and Board settings.
