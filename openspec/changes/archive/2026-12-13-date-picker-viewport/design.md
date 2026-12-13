# Design

## Context

The entry's date control is a native `<input type="date">` laid invisibly over the calendar icon. Clicking it raises the browser's picker popup anchored to the input's rect — a 24×24px box in the drawer's bottom-right corner. Chromium renders that popup extending right and down from the anchor without clamping to the window, so near an edge most of the calendar is off-screen (reproduced at the checklist, the last section of the drawer). No CSS or positioning of the input can guarantee the browser's own popup stays inside: its placement is the browser's, and it varies by engine.

## Goals / Non-Goals

**Goals:**

- The picker is always fully inside the viewport, wherever the entry sits in the drawer.
- Clicking the calendar still goes straight to a calendar — one click, no intermediate form (the previous change's requirement).

**Non-Goals:**

- Replacing native date inputs elsewhere (property fields sit mid-panel, where the browser popup fits, and typing a day is efficient there).
- A full date-picker feature set (range, time, locale week-start options). One month, arrows, today, clear.

## Decisions

- **A small component owns the calendar**: `DatePickerPopover` receives the trigger's rect, the current value, and pick/close callbacks; it computes its own clamped position (right-aligned to the trigger, flipped above when below would overflow — the swatch panels' grammar) and renders one month grid: weekday header, day buttons with full-date labels, today ringed, selected filled, prev/next month chevrons, and a footer with Clear date and Today.
- **Dismissal matches the other anchored panels, minus scroll**: outside press and resize close it; the shared dialog trap (`useDialogFocus`, as every `role="dialog"` surface must use) owns Escape, the Tab cycle and focus return, starting on the selected-or-today day. No scroll listener — the panel is clamped into the viewport, so scrolling the drawer detaches nothing, and a scroll-close would race the scroll that brought the entry into view.
- **Dates are plain `YYYY-MM-DD` strings** built and parsed in local time, the same shape the entry already stores; month navigation is local `Date` arithmetic on the first of the displayed month, so no timezone shifting can move a day.

## Risks / Trade-offs

- A custom calendar is more code than an input element, and its keyboard model (tab through days) is plainer than the native picker's segment editing. Days are buttons, arrows change month — every path a mouse user takes exists for keyboard too, one tab stop per day.
- Week starts on Sunday to match the browser pickers the app's other date fields show; locale-aware week start is a later refinement if ever wanted.
