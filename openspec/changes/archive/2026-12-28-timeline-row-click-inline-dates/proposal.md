# Proposal

## Why

Clicking a Timeline label row still opened the side drawer while only the date line opened the
inline editor, so the compact editor was hard to find and most Timeline clicks still showed the
whole drawer.

## What Changes

- Make any click on an editable Timeline label row open the compact inline date editor; the title,
  background and date line all lead there.
- Keep the drawer reachable from **Open details** inside the editor, and as the fallback for
  read-only or locked items.
- Underline label date lines with a dotted cue so the date affordance is visible.

Out of scope: restoring drag/link authoring and editing other item fields inline.
