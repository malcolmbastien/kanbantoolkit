# Proposal

## Why

The `#` issue picker opened on the whole workspace, so an empty query listed work from other boards
before the cards beside the reader. Once typing began, matching had to stay workspace-wide so cross-team
work could still be referenced. Comments also offered only `@` teammate mentions, not `#` issue
references.

## What Changes

- An empty `#` query in a description or comment offers the active cards placed on the board in view,
  excluding the card itself and archived cards.
- Once the query has text, the picker returns every active card in the workspace whose title matches,
  in title order, still excluding the current and archived cards.
- A comment can insert a `#` issue reference: the composer keeps its readable title, the posted
  comment draws a card chip, and clicking that chip opens the referenced card on its own board.

Out of scope: changing the `@` teammate picker's matching or result limit, and deriving comment
references into Card mentions in Relationships.

## Capabilities

### Modified Capabilities

- `board-model`: the `#` issue picker is board-first with a workspace-wide typed search, and works in
  comments as well as descriptions.

## Impact

- `src/domain/references.ts`, `src/domain/references.test.ts`
- `src/components/DescriptionEditor.tsx`
- `src/components/ItemPanel.tsx`, `src/components/item-panel/tabs.tsx`, `src/lib/mentionMarkup.ts`
- `e2e/references.spec.ts`, `e2e/mentions.spec.ts`
- `docs/using.md`, `docs/reading-a-board.md`, `AGENTS.md`
