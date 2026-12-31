# Design

`HomeBoardCard` handles clicks on its `<article>` and calls `onOpen` unless the target is an
interactive control (`button`, `a`, form control, label, menu or `[data-board-action]`). The board
title remains a focusable button for keyboard access; menu content is wrapped in a click-stopping
`display: contents` container so menu padding and controls never open the board.
