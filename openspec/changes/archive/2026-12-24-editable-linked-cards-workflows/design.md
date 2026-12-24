# Design

`BoardCanvas` already takes an `interactive` flag and an `onMove` seam. The linked cards band now
receives the Program board's `requestMove` and is interactive when the person may write items; the
move seam forwards to the source board, so its WIP and exit rules apply unchanged. In Edit layout
`BoardCanvas`'s own lane controls edit the lanes by their owning `boardId`, and the linked band
header shows `FlowAppearancePicker` for the flow's colour and icon.

Context follows the source board: card menus receive the card's board id, the drawer keeps an
optional `itemPanelBoardId`, and duplicate, move-to-lane, move-to-board and bulk-action paths accept
the source board when it differs from the current board. Linked initiatives summary bands stay
read-only.
