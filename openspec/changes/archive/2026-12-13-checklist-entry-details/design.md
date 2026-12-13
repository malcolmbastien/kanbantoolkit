# Design

## Context

This ports the PR's checklist-details commit (`81760ab`) onto current `main`, with one deliberate divergence: its expanded inline row. On `main` the checklist section renders in the drawer as today; the ported fields (`assigneeId`, `dueDate`, `doneAt` on `ChecklistEntry`) and store/domain helpers are the PR's, renumbered (migration 0055, schema 55) because 0053/0054 are taken. The server already guards checklist entries in `parseItem`'s checklist parser — the port extends that one function, the item reader and the checklist writer, so an unknown or malformed detail is dropped rather than refusing the item, matching the existing discipline.

## Goals / Non-Goals

**Goals:**

- Clicking an entry's calendar icon shows a date picker, in a popover, with the person choice beside it — never a second row that looks like another entry.
- Domain and server behaviour identical to the PR's tested version: tick stamps, untick clears, invalid due dates dropped at the server boundary.

**Non-Goals:**

- Showing `doneAt` anywhere in the UI. It is recorded for the record (and round-trips), as the PR kept it.
- Overdue styling for entry due dates. The entry row shows the day as plain text, as the PR did.

## Decisions

- **One popover, fixed like the swatch panels.** The calendar button records its rect; the panel is `position: fixed`, clamped inside the window, flipped above when it would overflow below — the `ColorSwatches` placement, copied because the drawer scrolls and an absolute panel would clip. Outside press, scroll/resize close it; Escape is heard in the capture phase (and stopped) so it closes the panel, not the drawer, and returns focus to the trigger.
- **The native picker is raised on open.** When the panel mounts, the date input is focused and `showPicker()` is attempted in a try/catch — supported browsers open the calendar immediately, which is the gesture the button already promises. Unsupported ones land in the focused field, where typing or the field's own indicator works. The panel stays open after a pick so the person can be set in the same visit; a **Done** button closes it deliberately.
- **Clear is a button, not an empty field hack.** *Clear date* sets the entry's due date to nothing through the same action as the field's change handler with an empty value; it disables when no date is set. Clearing the person is the select's existing *Nobody* option, unchanged from the PR.
- **Both toggle paths stamp.** The store has two tick paths (`toggleChecklistEntry`, and the older `toggleChecklistItem`); both now route through `withToggledChecklistEntry(item, id, now)`, so no caller can tick without a stamp.

## Risks / Trade-offs

- `showPicker()` throws in some browsers/contexts (notably when not visibly focused); the try/catch keeps the field-and-button path working everywhere.
- A fixed panel inside a scrolling drawer needs the scroll-close the swatch panels already have; without it the panel would detach from its entry on scroll.
