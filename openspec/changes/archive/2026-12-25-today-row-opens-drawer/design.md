# Design

`TodayView` separates opening the drawer from navigating. Row and title clicks call
`openItem(itemId, boardId)`, which sets the drawer's board scope without changing the active view or
selected board. The **Open** control still selects the item's board and then opens the drawer, as
before. The drawer's own **Open on board** control remains available while Today is behind it.
