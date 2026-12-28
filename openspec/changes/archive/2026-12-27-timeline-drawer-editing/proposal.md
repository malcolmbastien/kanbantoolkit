# Proposal

## Why

The Timeline opened the side drawer for item selection while also carrying separate date-editor
and dependency-picker popovers for the same work. The drawer already owns item dates and
dependencies, so those Timeline popovers were a second editing surface. Linking also only accepted
bar-to-bar drops, even though the frozen left column stays visible while bars scroll.

## What Changes

- Remove the Timeline date-editor popover, link-picker popover and their trigger handoff helper.
- Timeline date actions (calendar action, resize-handle click, touch hold or an undated item's
  **Schedule** click) open the item's side drawer on Overview, where target and due dates are
  edited and cleared.
- Timeline link actions (click, tap or Enter on a link handle) open the same drawer on
  Relationships, where dependencies live.
- Keep direct scheduling drags/resizes and drag-to-link authoring. A link handle drag can now drop
  onto any row label in the always-visible left column as well as another bar; the hovered target
  highlights and the same `canDepend` rule decides acceptance.

Out of scope: drag/resize behaviour itself, dependency storage, and the side drawer's existing
date and dependency fields.
