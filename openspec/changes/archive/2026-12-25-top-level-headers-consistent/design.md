# Design

`STAGE_COLUMN` gains a `groupHeader` tint one step deeper than its top-level `header`. `LaneBox`
returns every top-level column — leaf or container — to the stage `header`, while a nested
container (`!top && !isLeafCell`) takes `groupHeader`; nested leaf cells keep the solid cell style.
The existing container no-drop/refusal and leaf DropColumn behavior is unchanged.
