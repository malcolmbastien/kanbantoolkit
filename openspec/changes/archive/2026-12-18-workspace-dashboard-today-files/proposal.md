# Proposal

## Why

The previous change put Today and Files on each board's Dashboard. They are workspace-level views,
so the workspace dashboard — Workspace Home — is the right home for them, not a single board's
Dashboard.

## What Changes

- Remove the Today and Files buttons from the board Dashboard header.
- Add Today and Files actions to the Workspace Home header instead.
- Keep both pages out of the top bar, command palette and phone More sheet, and keep direct URLs.

## Capabilities

### Modified Capabilities

- `workspace-today`: Today is reached from Workspace Home, not a board Dashboard.
- `attachments`: the workspace Files view is reached from Workspace Home, not a board Dashboard.

## Impact

- `src/components/ManagementDashboard.tsx`, `src/components/BoardWorkspace.tsx`
- `e2e/today.spec.ts`, `docs/using.md`
- `openspec/specs/workspace-today/spec.md`, `openspec/specs/attachments/spec.md`
