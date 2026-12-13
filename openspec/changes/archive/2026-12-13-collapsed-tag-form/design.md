# Design

## Context

`collapsed-settings-forms` put the new-card-type and new-initiative-kind forms behind standard secondary buttons: open focuses the name field, create or cancel closes and clears, Enter creates and Escape cancels. The Tags tab kept its always-visible row — partly because tags were the third vocabulary added later, partly because the row also carries the tag icon trigger added with tag icons. Consistency is now cheaper than the exception.

## Goals / Non-Goals

**Goals:**

- The Tags tab opens on its list, like the Cards tab, with creation one press away.
- Identical gestures everywhere: same button style, same open/focus, same Enter/Escape, same close-on-create.

**Non-Goals:**

- Collapsing anything in the template editor, whose rows were deliberately left as they were.

## Decisions

- **Copy the type/kind pattern exactly.** A `creatingTag` boolean beside `creatingType`/`creatingKind` in `BoardSettings`, the same bordered **New tag** button with a plus mark, and a `cancelTag` beside `cancelType` that closes and clears the name and icon. No new component — the pattern is two booleans and a conditional, and a shared abstraction for three call sites in one file would obscure more than it saves.
- **The form's contents are unchanged**: colour swatches, icon popover trigger, name input, **Add tag**, and a **Cancel** button the row gains for symmetry with the other two forms. Escape in the name field joins Enter as a handler, as theirs do.

## Risks / Trade-offs

- One more click to create a tag in settings. That is the trade already accepted for types and kinds, and the tab now reads as one surface.
