# Design

`DropGap` keeps the rose dashed placeholder and its refusal data attribute, but no longer renders
text inside a region the dragged card covers. `BoardCanvas` passes `dragPreview.refusal` to
`DragLayer`, which renders a rose notice in the same fixed, top-most portal as the card. The
notice is placed above the card when the card has room, otherwise below it, and aligns toward the
inside of the viewport near the right edge. The existing target-lane ring, data attribute and
no-drop cursor are unchanged, and the regular drop notice still raises on release.
