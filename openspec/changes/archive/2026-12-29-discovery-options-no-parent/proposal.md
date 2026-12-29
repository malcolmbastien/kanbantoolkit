# Proposal

## Why

Discovery options are organized by type and tags before commitment, but their card menu still
offered **Set parent…** and **Remove parent** (including for legacy decomposition edges), and the
side drawer showed a Parent selector. Discovery options could also be offered as parents or
dependencies in other items' pickers.

## What Changes

- Refuse a discovery option as a parent or as a child in `parentRefusal`/`canSetParent`, and in the
  store and API parent writes (setting, clearing and cards created with a parent).
- Disable **Set parent…** and **Remove parent** on a discovery option's card context menu, and
  omit its **Parent** and **Dependencies** controls from the side drawer.
- Exclude discovery options from parent and dependency pickers everywhere.
- Keep the legacy read-only parent chain and summary reading intact while disabling edits.

Out of scope: migrating or deleting legacy decomposition edges, or changing dependency/parent
rules for committed delivery work.

## Capabilities

### Modified Capabilities

- `discovery-flow`: discovery options have no parent or dependency controls and are excluded from
  parent and dependency pickers until committed.

## Impact

- `src/domain/board.ts`, `src/store.ts`, `src/components/CardMenu.tsx`, `src/components/ItemPanel.tsx`,
  `src/components/BulkActions.tsx`, `src/components/BoardCanvas.tsx`, `server/operations/items.ts`,
  `server/workspace/routes.ts`
- `src/domain/board.test.ts`, `src/store.discovery.test.ts`, `server/discovery.test.ts`,
  `e2e/discovery.spec.ts`, `e2e/hierarchy.spec.ts`
- `AGENTS.md`, `docs/using.md`, `docs/reading-a-board.md`, `docs/rest-api.md`, `docs/mcp.md`,
  `server/mcp/tools.ts`
