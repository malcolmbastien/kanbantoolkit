# Proposal

## Why

Board settings offered **WIP limit enforcement** on program boards, but a program board makes no
cards flows of its own: its linked cards bands follow their owning boards' policies, so the
control has nothing to govern.

## What Changes

- Omit the **WIP limit enforcement** control from Board settings on program boards while keeping
  their title, description, template and Boards tab.
- Refuse `setBoardWipEnforcement` for a non-team board so a stale caller cannot store a policy the
  workspace does not offer.
- Keep the control on team boards and update the palette hint, guides, browser coverage and the
  board-model spec.

Out of scope: changing WIP limit behaviour on lanes or linked workflow bands, which continue to
follow the owning board's policy.
