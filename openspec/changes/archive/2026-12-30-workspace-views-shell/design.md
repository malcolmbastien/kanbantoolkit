# Design

## Shared shell and rail

`src/components/WorkspaceShell.tsx` owns the workspace-level shell: the tinted `#eef2f8` canvas on
the right and the `232px` `#f6f8fc` rail on the left, stacking on a narrow window. It renders the
same rail as Workspace Home:

- Places: **All boards**, **Today**, **Files**, and **Templates** when `template.manage` allows,
  with the active place marked `aria-current="page"`.
- Organization: **Categories** (Unfiled first) and **Labels** with the existing create, rename,
  recolour and delete controls gated by `board.design`.
- Foot: **Workspace settings**, always available; the Home-only archived toggle sits above it.

Choosing a category or label while on Today, Files or Workspace settings returns to Workspace Home
with that filter applied. Choosing **Templates** returns to Workspace Home on the templates
destination. The rail carries every touch target at the phone floor, and the existing top bar is
unchanged.

## Today

`TodayView` renders inside the shell with the Today rail entry active. The page header is plain:
**Today**, the date, and **Open My work**. Recent boards keep the 3-column compact link grid and use
the shared `BoardKindBadge`. My work turns its five counts into one tinted reading strip (neutral
all/open, amber due, rose overdue/blocked) above the existing Items to review table. Watched cards
and Watched updates keep the two-column 2/3 + 1/3 arrangement. No stored data or query changes.

## Files

`FilesView` renders inside the shell with Files active. Its heading stays **Files** with the one
explanation sentence and the workspace total count (`N files · size`). Search and **Newest first**
sit in a compact row above a dense white list card. Each row keeps its paperclip tile, filename and
metadata, then shows the shared kind badge, board link, indigo card chip and **Copy link** button.
A footer shows `Showing X of Y files.` and **Load more files** when the next page exists. Empty,
unavailable and error states remain inside the shell; Files remains read-only.

## Workspace settings

The URL view stays `view=admin` and the component stays `AdminView`; the user-facing place is
**Workspace settings**. The heading and subtitle are plain on the canvas, followed by the existing
tablist (`Workspace` when a workspace administrator is signed in, then the permitted admin tabs,
Snapshots and Workspace data). The Workspace tab renders a two-column overview:

- Left: **This workspace** (name form and Save) and **Workspace data** (storage/quota/persistence
  reading cells and Import board / Export / Import actions).
- Right: **At a glance** (factual Boards, Cards, Initiatives and People counts from the store) and
  **Recent snapshots** (the three newest browser snapshots with Restore, sharing the snapshot-ring
  hook with the Snapshots tab).

The demo and roles without workspace administration keep their permitted tabs; the shell rail is
present on every Workspace settings screen. `src/lib/title.ts` names the view **Workspace settings**.

## Verification

Browser coverage for the shared rail on Today/Files/Settings, the Today widths and kind badges,
Files shell and count, the signed-in Workspace settings overview and its glance/snapshot cards,
phone audits including Today and Files, plus the repository checks and full browser matrix.
