# Tasks

## 1. Shared shell and rail

- [x] 1.1 Extract the Workspace Home rail and canvas into `WorkspaceShell`/`WorkspaceRail` and use it from `BoardWorkspace`; verify Home tests and category/label management still work.
- [x] 1.2 Make the rail active state, Today/Files/Templates/Workspace settings navigation and cross-view category/label navigation work from every workspace view.
- [x] 1.3 Rename the user-facing place to **Workspace settings** (rail entry, heading and document title) while keeping `view=admin`.

## 2. Today, Files and Workspace settings

- [x] 2.1 Render Today inside the shell with the plain heading/date/Open My work header, kind-badged recent boards, five tinted My work reading cells and the two-column watched panels.
- [x] 2.2 Render Files inside the shell with the concise heading and total count, compact search row, dense file rows with shared kind badge and card/board actions, and the showing/load-more footer.
- [x] 2.3 Render Workspace settings inside the shell with the Workspace overview: This workspace, Workspace data, At a glance factual counts and Recent snapshots; keep every permitted tab and demo panel.

## 3. Docs, specs and verification

- [x] 3.1 Update `docs/using.md`, `docs/admin.md`, `docs/import.md`, `AGENTS.md` and OpenSpec deltas for the shared shell and renamed settings place.
- [x] 3.2 Update browser specs for the new labels, shared rail, Today/Files design and Workspace settings overview; add Today and Files to the phone audit.
- [x] 3.3 Run `typecheck`, `lint`, unit tests, `spec:validate`, `docs:check`, `scan`, `portable`, build/size/site/smoke and the full Playwright matrix.
