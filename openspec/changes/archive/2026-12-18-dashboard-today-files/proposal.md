# Proposal

## Why

Today and Files sat permanently in the top bar as workspace-level views, competing with the board's
own navigation on every screen. They are occasional workspace views, and the Dashboard is the
natural place to offer them.

## What Changes

- Remove Today and Files from the wide top bar's workspace navigation, the phone More sheet and the
  command palette.
- Add **Today** and **Files** links to the header of every board's **Dashboard** view.
- Direct `?view=today` and `?view=files` URLs continue to open those views as before.

## Capabilities

### Modified Capabilities

- `workspace-today`: Today is reached from a board Dashboard, not the top bar, command palette or
  phone More sheet.
- `attachments`: the workspace Files view is reached from a board Dashboard, not the top bar,
  command palette or phone More sheet.

## Impact

- `src/components/TopBar.tsx`, `src/components/PhoneTopBar.tsx`, `src/components/CommandPalette.tsx`
- `src/components/ManagementDashboard.tsx`, `src/App.tsx`
- `e2e/today.spec.ts`, `e2e/phone/shell.spec.ts`, `docs/using.md`
- `openspec/specs/workspace-today/spec.md`, `openspec/specs/attachments/spec.md`
