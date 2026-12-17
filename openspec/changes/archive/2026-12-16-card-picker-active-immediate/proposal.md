# Proposal

## Why

The `#` card picker waited for a query before appearing, and then offered archived cards alongside
live work. A person referencing a card wants the picker as soon as they type `#`, with active cards
only and an easy way out if they meant to type ordinary text.

## What Changes

- Typing `#` in a description opens the searchable card picker immediately, including with no query.
- The picker suggests active cards other than the card being edited; archived cards are not offered.
- Typing filters by title. Escape closes the picker without changing the typed text or closing the
  card drawer, and `# ` at the start of a line still starts a heading.
- A reference to a card that is archived later stays readable in the description with its chip.

## Capabilities

### Modified Capabilities

- `board-model`: the card-reference picker opens on `#`, offers active cards only, and closes on Escape.

## Impact

- `src/components/DescriptionEditor.tsx`
- `e2e/references.spec.ts`
- `AGENTS.md`, `docs/using.md`, `docs/reading-a-board.md`
- `openspec/specs/board-model/spec.md`
