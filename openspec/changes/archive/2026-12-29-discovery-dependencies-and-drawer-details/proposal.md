# Proposal

## Why

Discovery options are pre-commitment: they can carry links to delivery work on another board that
the board's boundary workflow cannot draw normally, and Connections over discovery reads odd
cross-board states. Keeping discovery organized by type and tags keeps it contained and readable.

The Overview **Details** disclosure also replaced its read-only facts with the editable properties
form when expanded, so the facts on screen changed completely instead of the disclosure simply
revealing the fields. The expanded drawer was also too tall because of generous vertical spacing.

## What Changes

- Refuse dependency links in either direction when either endpoint is placed in a discovery flow,
  in `canDepend`, the store, the API and the MCP tool. Remove existing links touching discovery
  options through browser state migration, server database migration and workspace import.
- Keep the Details summary visible when expanded and reveal the editable fields beneath it.
- Reduce vertical spacing in the card side drawer between labels and fields, on fields and controls,
  and around its sections, while keeping the two External link boxes side by side.

Out of scope: changing discovery stages, WIP, exit criteria, card types or tags; changing the
discovery movement or commitment rules; changing other drawer tabs or fields' validation.

## Capabilities

### Modified Capabilities

- `dependencies`: discovery options carry no dependencies in either direction.
- `discovery-flow`: discovery options are organized by type and tags, not dependencies.
- `board-model`: Overview Details keeps its summary facts visible while expanding the editable fields.

## Impact

- `src/domain/derive.ts`, `src/components/ItemPanel.tsx`, `src/components/ItemHierarchySections.tsx`
- `src/store.ts`, `src/store/migrations.ts`, `src/domain/seed.ts`, `src/index.css`
- `server/operations/items.ts`, `server/workspace/validate.ts`, `migrations/0073_discovery_no_dependencies.sql`
- `openspec/specs/dependencies/spec.md`, `openspec/specs/discovery-flow/spec.md`, `openspec/specs/board-model/spec.md`
- Tests, docs and the guide
