# Proposal

## Why

The Relationships table that combines a connected objective with the parent chain was headed
**Roll up into** — awkward copy for the same section that already reads **Rolls up to** when a
chain stands alone. The objective row's board link was also not right-aligned with the ancestor
rows' board links, so the table's right edge looked ragged.

## What Changes

- Use one **Rolls up to** heading for the table, whether it contains an objective row, a parent
  chain, or both.
- Right-align the objective row's board link on the same inset as every ancestor row, so all
  board links in the table end at the same edge.
- Update e2e coverage, guides, AGENTS and the initiative-hierarchy spec.

Out of scope: the data model, which parent/objective is shown, and the objective row's content.
