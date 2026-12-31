# Design

`WorkspaceDataPanel` removes its persistence tile, tone/text mapping and manual request button; the
remaining `Storage used` and `Quota` cells share a two-column grid. `StorageStatus` drops `persisted`
and `requestPersistence`/the automatic persist call are removed, leaving only failure flags and
storage estimates.
