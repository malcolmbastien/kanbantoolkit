# Design

`WorkInspector` takes an `onOpenInitiative(itemId)` callback. `WorkMapView` wires it to the store's
`openItem(work.itemId, boardId)`, the same door the board uses, so the standard `ItemPanel` mounts
for the initiative with the board scope set for its controls. The Work map's local selection and
reading survive the drawer; the URL gains `item=<id>` beside `view=workmap` and loses it when the
drawer closes.
