# Design

`PersonPicker` gains an optional `limit`: matches are computed as before, then the visible slice is
capped and a footer reports how many more remain with a type-to-narrow hint. The dropdown's
scrollable option list and footer are separated so the listbox holds only options. Existing callers
keep the default unlimited behavior.

The assignee section of `FilterPanel` uses `peopleOf(users, filters.assigneeIds)` for selected
chips (avatar or former-member mark, name, remove control) inside a dense field, with a full-width
bare `PersonPicker` below them and `limit={20}`. **Unassigned** remains a checkbox row under the
field and composes as before. Removing chips or the Unassigned toggle updates `filters` immediately.
