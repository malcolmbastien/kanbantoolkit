# Proposal

## Why

Work is distributed across boards, and the workspace's readers need a daily surface that answers
what needs attention now before they browse the full list of boards. Recent boards already existed
but competed with the board list on Workspace Home, and uploaded files could only be found by
opening the card they belong to.

## What Changes

- Add a **Today** view at `view=today`, available from the workspace navigation, command palette
  and the phone's More sheet. It shows derived workspace counts (open cards, due this week,
  overdue, blocked), the current person's work in Upcoming / Overdue / Completed groups, deadlines
  grouped Overdue / Today / Tomorrow / This week, boards needing attention, updates on watched
  cards, and recent boards for quick access.
- Remove **Recent boards** from Workspace Home's Boards tab; Favourites stay there. Recent boards
  now mean the boards opened lately in this browser, including starred ones.
- Add a read-only **Files** view at `view=files`, available from the same workspace navigation and
  palette, listing every attachment uploaded in the workspace. Each row links to the file, opens
  the card on its board, and offers **Copy link**. The view adds no upload, rename, delete or other
  file management. A workspace attachments list route supports it.

## Capabilities

### New Capabilities

- `workspace-today`: the Today view and its derived daily reading.

### Modified Capabilities

- `board-home`: Workspace Home keeps favourites and leaves recent boards to Today.
- `attachments`: the read-only workspace files list and its route.

## Impact

- `src/domain/today.ts`, `src/components/TodayView.tsx`, `src/components/FilesView.tsx`
- `src/lib/url.ts`, `src/lib/useUrl.ts`, `src/store.ts`, `src/store/view.ts`, `src/App.tsx`
- `src/components/{TopBar,PhoneTopBar,CommandPalette,BoardWorkspace}.tsx`
- `server/attachments.ts`, `server/operations/attachments.ts`
- docs, OpenSpec specs, unit/server/e2e tests
