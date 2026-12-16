# Design

The gate already lives in `exitCriteriaBlock` and `moveCard`. A pure helper,
`exitCriteriaMoveBlock(items, placements, lanes, boardId, itemIds, targetLaneId)`, mirrors that
rule for the drag preview: it ignores cards already in the target lane and returns the first
blocked carried card, so a group refuses as a whole as the bulk move does.

`BoardCanvas` resolves the lane and gap under the pointer as before, then asks the helper about
the target lane. The refusal message rides on `DragPreview` in `lib/drag.ts` — equality includes
it so the preview updates when the hint appears or clears. `DropColumn` receives it only for the
target lane, marks the lane with `data-drop-refusal` and a rose inset ring, and passes it to
`DropGap`, which draws a rose dashed hint with a ban mark and the domain sentence instead of the
ordinary shadow. A tiny Mini tile keeps the icon and puts the full sentence in its title/accessible
name. The board surface switches to `cursor-not-allowed` while the refusal preview is in force.
Releasing still runs the normal move path, leaving the existing `MoveBlocked` notice unchanged.
