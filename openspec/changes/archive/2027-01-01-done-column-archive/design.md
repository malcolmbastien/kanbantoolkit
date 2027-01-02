# Design

## Context

`runAutoArchive` ran from `App` on workspace open, selecting any non-archived item whose derived
status was resolved with `(resolvedAt ?? createdAt)` at least `AUTO_ARCHIVE_DAYS` old. `resolvedAt`
still records when work entered Done and is read by metrics and planning, so that stamp stays.
Removing the sweep only removes the automatic filing decision.

The board has several cards flows and a separate initiatives flow. The old board-wide
`archiveDoneOnBoard` action was removed when automatic filing existed and mixed every flow on the
board. The Done column is the natural scope: a header belongs to one flow and its own subtree,
including any split or folded cells beneath a top-level Done column.

## Decisions

- **No automatic filing, no replacement setting.** Finished work stays where the person left it.
  There is no timer, startup sweep, workspace constant or setting. Existing migration history and
  API notes remain historical; no new column or route is added.
- **The action belongs to the top-level Done column of a cards flow.** It is offered only in read
  mode when the person may write, the board is not archived, the flow is a cards flow, and the
  column has at least one live card. It is omitted in Edit layout, on the initiatives flow and
  when the column is empty. One flow’s action never touches another flow’s cards.
- **One store seam computes candidates from state, not from what is visible.** The store action
  takes the lane id, verifies it is a top-level Done lane of a cards flow, collects live
  non-initiative cards placed on that lane’s board in its subtree, and files them through
  `fileAway`. Folded cells and split cells are therefore included, and filters never narrow what
  the action files. Confirmation names the count and does not ask for a reason.
- **Folded Done strips keep the same action.** A collapsed column still exposes the archive control
  so folding Done does not hide the only bulk filing path for that column.

## Risks / Trade-offs

Boards that relied on the week-long sweep will now accumulate finished cards until someone files
them. That is the intended trade-off: the column-local action is one click away, and the Archive
view remains available for restoring mistakes.
