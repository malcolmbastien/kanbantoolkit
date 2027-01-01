# Design

`BoardView`'s `[data-board-scroll]` container and `ManagementBoard`'s scroller add
`[scrollbar-gutter:stable]`. Browsers that support the property reserve the vertical scrollbar
track on both overflow and non-overflow states, keeping the content box width constant. The
regression test compares column widths at a tall viewport (no vertical scrollbar) and a short one
(forced scrollbar).
