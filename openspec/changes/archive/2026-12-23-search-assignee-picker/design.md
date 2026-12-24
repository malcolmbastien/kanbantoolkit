# Design

`BoardSearchView` already computes sorted `users`. Use `peopleOf(users, filters.assigneeIds)` for
the selected chips (with `PersonAvatar` or the former-member look), mirroring `FilterPanel`.

Add a `SearchPersonFilter` beside `FilterSelect` in `BoardSearchView.tsx`:

- A plain `<div>` wrapper (`data-search-filter="person"`) with the same label typography as
  `FilterSelect`, not a `<label>` around the multi-control field.
- A `data-dense` well holding removable chips, a bare `PersonPicker` with
  `exclude={filters.assigneeIds}`, `limit={20}` and `closeOnPick`, and an **Unassigned** checkbox
  with a touch-sized row (`pointer-coarse:min-h-11`).
- The field's chip remove buttons match the drawer's accessible names:
  `Remove <name> from the assignee filter`.
- `FilterSelect` gets `data-search-filter="<label lowercased>"` so the alignment test can measure
  all seven fields rather than a fixed count of selects.

The filter block remains one CSS grid; only the Person cell can become taller when chips wrap.
On phone, the existing Filters toggle still hides the whole block until opened, and the field's
controls stay on the touch-size floors.
