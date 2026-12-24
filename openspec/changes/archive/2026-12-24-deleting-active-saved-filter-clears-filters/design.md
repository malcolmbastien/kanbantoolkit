# Design

`removeSavedFilter` in `src/store.ts` compares the removed set with the live filters before
dropping it: in the Card filters drawer that is `filters`, while in Search it is
`{ ...filters, text: boardSearch.trim() || undefined }` when `showSearch` is on. If they match and
a filter is active, the action resets `filters` to `NO_FILTERS` and, in Search, clears `boardSearch`
as well.

Both delete confirmations compute whether the row being removed is the surface's `activeSaved`
and word the body accordingly — active says the active filters will be cleared, inactive keeps
the existing "stay as they are" copy. In Search the confirm callback also resets the local stage
to `all` when the active set was deleted. No persistence, schema or matching changes.
