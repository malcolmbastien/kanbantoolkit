# Design

- **Today is a view, not a stored dashboard.** `src/domain/today.ts` derives the workspace pulse,
  deadline groups and boards needing attention from the existing graph (`buildBoardModel`,
  `boardAttention`, due-state rules and `isInitiativeItem`). A card is counted once across boards;
  done and archived work is excluded. No new fields are persisted.
- **Personal work reuses My work.** Today reads the same `myWork` domain reading and person
  selection as the My work drawer. On a signed-in instance the account determines the person; on
  the static demo the inline picker sets the local person.
- **Watched updates reuse the inbox.** Today reads the same `inboxRows` / `inboxUnread` store
  fields and `inboxSentence` / `inboxWhere` helpers as the top-bar InboxBell, and its mark-all-read
  button calls the same watch helper. Clicking a row opens the card on its board.
- **Recent boards move, not multiply.** `recentBoardList` no longer filters out favourites because
  the recent list now lives on Today while favourites remain on Workspace Home. Both are still
  this browser's local history.
- **Files is a read-only reading of the attachments table.** `GET /api/workspace/attachments`
  requires `board.read`, returns 503 without a blob store, and lists this workspace's attachment
  records newest first. The client joins records to the workspace graph for card and board
  context. File names open the existing download route; Copy link copies the absolute route URL.
  The view does not call upload or delete routes.
- **Navigation stays one row.** Today and Files are workspace-level flags beside `showBoards` and
  `showAdmin`, serialized as `view=today` and `view=files`. The wide bar offers compact workspace
  buttons; the phone's More sheet and command palette reach the same views. Leaving a board while
  an unsaved design is open uses the existing confirmation.
