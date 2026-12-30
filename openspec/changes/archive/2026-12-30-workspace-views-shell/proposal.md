# Proposal

## Why

Workspace Home now has a dense, coloured board-library format and a left rail for the workspace's
places. Today, Files and Workspace settings still live outside that rail with their own page chrome,
so moving between workspace-level views feels like leaving the library instead of moving inside it.
Stitch has reviewed updated desktop screens for the three views in the same shell.

## What Changes

- Share one Workspace Home shell and left rail across Workspace Home, Today, Files and Workspace
  settings. The active destination is lit, categories and labels from another view land on Workspace
  Home filtered, and the foot entry reads **Workspace settings** everywhere.
- Bring **Today** into the shell: plain page heading with date and **Open My work**, recent boards
  with separate board-kind badges, the five-cell My work reading strip with tinted factual cells,
  the dense review table and the two-column Watched cards / Watched updates panels.
- Bring **Files** into the shell: plain heading with subtitle and workspace file total, compact
  search row, dense file rows with kind badge, board link, card chip and **Copy link**, and a footer
  showing the visible count with **Load more files** when there is more.
- Bring **Workspace settings** into the shell and rename the place from Admin / Workspace data to
  **Workspace settings**. The Workspace tab becomes a dense overview: This workspace and Workspace
  data on the left, factual At a glance counts and Recent snapshots on the right. The existing
  permitted tabs and panels remain.
- Update browser coverage, docs and OpenSpec main specs for the shared shell and the three views.

## Capabilities

### Modified Capabilities

- `board-home`: shared workspace shell/rail and the Workspace settings overview.
- `workspace-today`: Today in the shared shell with kind badges and reading cells.
- `attachments`: Files in the shared shell with the summary count and footer.

## Out of Scope

- Changing any server route, persistence shape, role rule or sync contract.
- A workspace-wide Archive destination; the board-scoped Archive stays where it is.
- Adding new file management controls to Files; it remains read-only.
- Changing the board surfaces or the global top bar.
