# Proposal

## Why

The Program board's **Link a workflow** picker lists every candidate workflow from every board in
one mixed list. A person linking a team workflow has to know which workflow belongs to which board
before selecting it. Splitting the picker into a board choice and then a workflow choice from that
board makes the two decisions explicit and keeps the workflow list focused.

## What Changes

- The **Link a workflow** dialog first lists candidate boards, each with its type and the number
  of workflows available to link.
- Choosing a board shows only that board's remaining linkable workflows.
- A back control returns from the workflow step to the board step.
- Both steps keep their own search field.

## Capabilities

### Modified Capabilities

- `board-model`: the linked-workflow picker is a two-step board-then-workflow choice.
