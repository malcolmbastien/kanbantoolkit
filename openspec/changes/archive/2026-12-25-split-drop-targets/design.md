# Design

`LaneBox` marks every container header with `data-lane-group`, a columns or rows glyph and a dashed
group header when nested; leaf cells keep the solid cell header and visually mark their whole column
with `data-drop-ready` while `ctx.drag.itemId` is set. `BoardCanvas.gapUnder` checks the header under
the pointer: a group header yields no gap and rejects the release instead of falling through to the
nearest leaf; a leaf body still resolves to its `[data-lane-id]` DropColumn and accepts the drop.
