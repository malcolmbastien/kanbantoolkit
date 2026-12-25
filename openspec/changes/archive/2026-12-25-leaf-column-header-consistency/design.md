# Design

`stageTone` in `LaneBox` is true only for a container (`!isLeafCell`) with a stage, so a top-level
leaf stage column takes the same solid `border bg-surface/75` header as a nested leaf cell. Top-level
leaf columns keep their stage-tinted outer frame and uppercase name for stage identity. Container
headers keep their stage tint, group glyph, no-drop cursor and refusal in `BoardCanvas.gapUnder`.
