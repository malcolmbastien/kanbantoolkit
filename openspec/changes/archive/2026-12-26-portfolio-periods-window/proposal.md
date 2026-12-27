# Proposal

## Why

The read-mode summary was carrying period creation, editing and deletion beside the period reading,
and its native period select squeezed names and dates onto one line. Delete period also appeared
only for empty periods, so writers could not tell where it had gone. Period management belongs in
one dedicated window, while the board keeps only the period picker that switches the displayed
period.

## What Changes

- Move period management into a **Periods** dialog opened from the portfolio secondary bar beside
  **Edit objectives**: create, inline edit and delete periods there.
- Always show Delete period in the dialog; disable it with a reason while objectives are committed
  to that period.
- Replace native period selects with a wide `PeriodPicker` whose trigger and options show the
  period name on its own line above the date range, unobstructed.
- Keep only the period picker on the read summary and editing toolbar; remove inline period
  management controls from both the board summary and the Edit objectives toolbar.
- Update browser coverage, guides, AGENTS and the initiative-hierarchy spec; archive and validate.

Out of scope: changing the objective draft Save/Cancel behavior or mapping rules.
