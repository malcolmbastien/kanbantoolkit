# Proposal

## Why

The bulk selection bar offered delivery actions that do not apply to a discovery option: **Roll up
to** and moving to another board. It also had no way to send several Ready to commit options
through the commitment gate together, even though each option already has its own send action.

## What Changes

- In a discovery selection, the bulk bar omits **Roll up to** and moving to another board.
- Its **Lane** control lists the discovery cells, so a bulk move stays inside the discovery flow.
- When every selected option is in **Ready to commit**, the Move group offers **Send to Delivery**.
  It sends the whole selection to one delivery flow: straight away on a Program board's single
  destination, or through the destination picker on a Team board. A mixed or not-ready selection
  does not offer it.
- Sending several options together is all-or-nothing: if any option cannot commit, none moves.

Out of scope: changing the commitment gate, exit criteria, WIP policy or single-card actions.

## Capabilities

### Modified Capabilities

- `discovery-flow`: discovery bulk controls stay within discovery and send all-ready selections together.

## Impact

- `src/components/BulkActions.tsx`, `src/components/CommitPicker.tsx`, `src/store.ts`
- `e2e/discovery.spec.ts`, `src/store.discovery.test.ts`
- `docs/using.md`, `docs/reading-a-board.md`, `AGENTS.md`
