# Design

`BulkActions` reads each selected placement's flow and effective stage. A discovery selection gets
discovery leaf lanes in **Lane**, hides **Board** and **Roll up to**, and shows a **Delivery**
button only when every selected option's stage is `readyToCommit`. The button calls the single
commit action for one card, or `commitOptions` for several. `commitOptions` plans every option on
one advancing slice with `commitOptionOperation`; if any is refused or held, nothing is written. If
all commit, items, placements, ranks, history and selection are written once.

For multiple destinations it opens the existing destination picker with `itemIds`; the picker
titles itself **Send N options to Delivery** and commits the selection to the chosen flow.
