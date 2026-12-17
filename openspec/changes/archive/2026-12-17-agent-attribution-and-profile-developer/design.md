# Design

- Board Activity is normally fed by the browser client after a local write. Token operations run
  without a browser, so they write the same `board_activity` rows server-side at the operation seam,
  using the actor's user id and the token name as `via`. Replayed idempotent requests return before
  writing, so they do not add duplicate rows.
- Agent provider marks are chosen by token name with case- and punctuation-insensitive matching.
  The SVGs are bundled from `@lobehub/icons-static-svg` under `src/assets/agent-icons/`, so no external
  image request is made and the CSP remains self-only. Unknown names keep a generic agent glyph.
- Profile keeps its single dialog and adds accessible Profile/Developer tabs; the Developer panel
  reuses the existing `TokenPanel` and `ConnectAgent` components unchanged in behaviour, and the
  separate `DeveloperDialog` and account-menu entry are removed.
- Existing card history `via` values and audit `api.write` rows already name the token; no schema
  migration is needed.
