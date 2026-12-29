# Design

## Context

`Item.discarded` is the persisted "filed away unfinished" flag used by progress and rollup.
`archiveOutcome(item, graph)` names the outcome, while `fileAway` writes the flag and log entry.
Discovery options and delivery items share that storage, so the distinction is carried by the
item's placement flow family and the history kind.

## Decisions

- **Unfinished storage stays `discarded: true`.** It is the existing unfinished marker used by
  rollups, board models and the server schema, so no migration is needed. `archiveOutcome` returns
  `completed`, `discarded` or `cancelled`: a persisted unfinished item is discarded only when a
  placement sits in the discovery family, otherwise it is cancelled; legacy unflagged archived work
  follows the same flow rule.
- **History records the word.** `ItemLogKind` gains `cancelled`, written by `fileAway` for delivery
  unfinished work and rendered as **Cancelled**. Server validation and provenance accept it.
- **A separate confirmation exit.** Cancel is the action, so `ConfirmRequest` accepts an optional
  `dismissLabel`; cancel dialogs use **Keep** to leave the card in place. Discovery discard keeps
  the default Cancel exit.
- **Storage and lists agree.** `isDiscarded` keeps its progress meaning (any unfinished archived
  work); `ArchiveView` and archived drawer rows render the three outcomes from `archiveOutcome`;
  health renames its flag and label from discarded to cancelled.

## Risks / Trade-offs

The word "Cancel" also names dismissing dialogs, forms and drafts; the card filing action is scoped
to menus and its confirmation uses **Keep** as the dismissal so the two never collide.
