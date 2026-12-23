# Proposal

## Why

- The Files header repeated the actions already offered by every row ("Read a file, open its card
  or board, or copy its link") beside the one line that says what the view lists.

## What Changes

- Keep only "Every file uploaded to a card across the workspace." under the **Files** heading.
- Leave every row's Open, card, board and **Copy link** controls and the read-only behavior
  unchanged.

Out of scope: the Files rows, search, summary counts, unavailable state and Workspace views.

## Capabilities

### Modified Capabilities

- `attachments`: the Files header stays concise without repeating row actions.

## Impact

- `src/components/FilesView.tsx`
- `e2e/files.spec.ts`
