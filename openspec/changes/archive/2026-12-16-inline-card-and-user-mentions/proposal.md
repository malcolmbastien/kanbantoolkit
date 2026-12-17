# Proposal

## Why

Cards need a way to point at other cards as context without inventing a hierarchy or a blocking
dependency. Typing a reference where the reason is written — in the card’s description — lets the
sentence explain why the cards belong together. Teammates are already tagged with `@` in comments;
descriptions should use the same symbol for people, and `#` for cards.

## What Changes

- A card description’s rich editor tags a teammate with `@` and references another card with `#`
  from searchable pickers. Both insert as inline chips backed by stable ids, so chips show the
  target’s current name or title after a rename.
- Comments keep `@` for teammates. `# ` at the start of a line in a description still starts a
  heading.
- Clicking a card chip opens that card, including on another board. A deleted target falls back to
  its saved label; an archived target stays readable.
- The card’s **Relationships** face gains a **Card mentions** section: **Mentions** lists cards this
  description references, and **Mentioned by** lists cards whose descriptions reference this one,
  with the matching sentence as context.
- Teammates tagged in a description appear under **Mentions** in **My work**, opening the card on
  Overview; dismissing hides the row for that person in that browser.
- Card references are context only: they never affect status, rollup, dependencies, WIP or flow
  metrics. Search reads the rendered labels, never the stored ids.

Out of scope: card references in comments, a separate Related-link entity, board-canvas lines for
mentions, and email-digest delivery for description tags.

## Capabilities

### Modified Capabilities

- `board-model`: rich inline teammate tags and card references in descriptions, derived card-mention backlinks, and description tags in My work.
- `search`: description references are searched and excerpted by their labels, not stored ids.

## Impact

- `src/domain/{references,mentions,search}.ts`, `src/lib/{markdown,richText,mentionMarkup,referenceMarkup}.ts`
- `src/components/{DescriptionEditor,ItemPanel,MyWorkView}.tsx`, `src/components/item-panel/tabs.tsx`
- Unit and Playwright coverage
- `AGENTS.md`, `docs/{using,reading-a-board,data-model-v2}.md`, `openspec/specs/{board-model,search}/spec.md`
