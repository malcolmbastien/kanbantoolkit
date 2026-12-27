# Proposal

## Why

The timeline could author a dependency only by dragging a bar's link handle with a mouse, leaving
keyboard and touch users without a path to the same write and making the handle inert when tapped
or activated.

## What Changes

- Activating the link handle by mouse click, touch tap, Enter or Space opens a searchable picker of
  the items that can wait on the source bar; only items `canDepend` accepts are listed.
- Search matches title, board and type; choosing a candidate calls the existing `addDependency`
  write and closes the picker, while Escape or Close dismisses it.
- Dragging the handle onto another bar keeps its existing preview and write path.

Out of scope: changing dependency rules or adding any new link storage.
