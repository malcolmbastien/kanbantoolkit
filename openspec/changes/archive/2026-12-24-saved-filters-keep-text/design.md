# Design

`saveFilter(name, text?)` uses the provided `text` when defined (including an empty string), and
otherwise falls back to `filters.text` as before. It trims the saved text and checks
`hasActiveFilters` on the merged set, so a Search query alone can be saved.

In `BoardSearchView`:

- `savableFilters = { ...filters, text: query.trim() || undefined }` drives `activeSaved`,
  `canStartSave` and `canSave`.
- `onSave` calls `saveFilter(saveName, query.trim())`.
- Applying a saved filter looks up its `filters.text`, calls `applySavedFilter(id)`, clears the live
  `filters.text` (Search has no visible board text field), and sets `boardSearch` to the saved text
  or empty.

The drawer keeps calling `saveFilter(saveName)` and `applySavedFilter(id)`; its Text field is the
text filter.
