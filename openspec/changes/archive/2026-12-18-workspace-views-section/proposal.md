# Proposal

## Why

Today and Files sat in Workspace Home's header among board actions such as Import board, New board
and Search. They are workspace-level destinations, not board-management controls, and deserve their
own section away from those actions.

## What Changes

- Give Today and Files their own **Workspace views** section below the Workspace Home header, with
  icon, name and a short description per card.
- Keep them out of the Workspace Home header actions and remove the header buttons.
- Keep both out of the top bar, command palette and phone More sheet, and keep direct URLs.

## Capabilities

### Modified Capabilities

- `workspace-today`: Today is offered from Workspace Home's own Workspace views section.
- `attachments`: the workspace Files view is offered from that same Workspace views section.

## Impact

- `src/components/BoardWorkspace.tsx`
- `e2e/today.spec.ts`, `docs/using.md`
- `openspec/specs/workspace-today/spec.md`, `openspec/specs/attachments/spec.md`
