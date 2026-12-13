# Design

## Context

The previous change (`checklist-entry-details`) replaced the PR's expanded second row with a fixed popover modelled on the swatch panels. In the drawer that reads as a panel inside a panel, and the button's promise (a calendar icon) and its behaviour (a form) disagree. Both controls the popover held are native browser controls that open on their own: a date input's picker and a select's dropdown. The row has room for two small icon buttons beside the remove button if each is honest about what it opens.

## Goals / Non-Goals

**Goals:**

- Clicking the calendar icon shows a calendar. Clicking the person icon shows people. Nothing else opens.
- Keyboard and screen-reader users get real, labelled form controls, not clickable decoration.

**Non-Goals:**

- A custom calendar widget or people menu. The native controls are the accessibility story.

## Decisions

- **Overlay native controls, don't simulate them.** Each icon sits in a small relative wrapper; the real `<input type="date">` / `<select>` is absolutely positioned over it at `opacity-0`, so the click a user makes lands on the native control itself and its picker/dropdown opens anchored to the button. The wrapper takes a visible focus ring via `focus-within`, since the control itself is invisible.
- **The date input also calls `showPicker()` on click** (guarded try/catch): a click on the covered area may land outside the input's own indicator, and the explicit call is what guarantees the calendar appears rather than segment editing. Browsers without it still open the picker from the input's indicator or accept typed segments.
- **Clearing the day is its own tiny button** beside the due-day text, visible only while a day is set and labelled for the entry it clears. The native picker has no clear affordance of its own, and burying deletion in segment-editing would be undiscoverable.
- **The assignee initials chip stays** as the read-back, exactly as the due-day text does; the person control's visible icon is covered by the select, so the chip is how a set person reads at rest.

## Risks / Trade-offs

- An opacity-0 select is focusable but invisible; the wrapper's `focus-within` ring is the only focus indication, which is why it is styled as strongly as other focus rings in the drawer.
- `showPicker()` on a mostly-covered input is well-supported in Chromium; elsewhere the input's own indicator (also covered, but clickable through the overlay) remains the path.
