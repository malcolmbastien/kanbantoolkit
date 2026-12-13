# Proposal

## Why

The checklist entry's calendar opens the browser's native date picker anchored to an invisible 24px input in the drawer's bottom-right corner. The browser positions that popup from the input's rect and does not clamp it into the viewport: at the bottom-right of the drawer the calendar renders mostly off-screen, its days cut off at the window edge.

## What Changes

- The calendar button opens a date picker the app renders itself: a one-month calendar grid in a small fixed panel, clamped inside the viewport and flipped above the button when there is no room below — the same placement grammar as the colour and icon popovers.
- Picking a day sets the due date and closes; **Clear date** in the panel footer removes it; month arrows move between months; Escape closes only the panel and returns focus to the button.
- The invisible native date input over the calendar icon is removed.

Out of scope: adopting the custom picker anywhere else (the drawer's own date fields keep their native inputs, in mid-panel positions where the browser's popup fits), and any change to what a due date means.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `board-model`: the entry's date picker stays within the viewport wherever the entry sits, replacing the native-picker requirement.

## Impact

- `src/components/DatePickerPopover.tsx` (new) — the clamped calendar panel.
- `src/components/ItemPanel.tsx` — the calendar button opens it; the overlay input goes.
