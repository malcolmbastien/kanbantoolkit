# Tasks

- [x] 1.1 Define account roles (Admin, Board Creator, Board Reader) and per-board roles (No Access, Reader, User, Manager, Administrator) in `src/domain/roles.ts` and cover the matrix in `roles.test.ts`.
- [x] 1.2 Add migration 0077 with board visibility, board members and the legacy Admin workspace seat; remove instance-role authorization from sessions, access checks, token scopes and admin routes.
- [x] 1.3 Implement board access resolution and private-board filtering for workspace payloads, search, activity, changes, movements, notes, attachments, API/MCP operations, watches, inbox and digests; enforce board roles on writes, comments, locks and board design; preserve hidden boards across design writes.
- [x] 1.4 Add the Board settings Access tab for account Admins and board Administrators with visibility and per-person board roles; update client permissions to use resolved board roles; keep Readers strictly read-only with no comment composer.
- [x] 1.5 Add targeted server and permission tests (`server/board-access.test.ts`, `roles.test.ts`, `scopes.test.ts`, `permissions.test.ts`, `v1.test.ts`) and update guides, manual, OpenSpec deltas and docs; verify typecheck, lint, spec validation, scan, portable and docs check.
