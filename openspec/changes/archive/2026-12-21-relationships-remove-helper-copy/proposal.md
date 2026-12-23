# Proposal

## Why

- The Relationships tab carried explanatory paragraphs beneath planned dates, dependencies and
  card mentions, plus long empty-state instructions, adding copy without adding facts a reader
  needs beside the records and counts already shown.

## What Changes

- Remove the planned-dates explanation paragraph.
- Remove the dependency disclaimer and shorten empty dependency groups to a plain **Nothing.**
- Remove the card-mentions disclaimer, the `#` instruction and the long empty-state sentences;
  empty Mentions and Mentioned by groups read **Nothing.**
- Keep headings, counts, record rows, **Add a dependency** and every interaction unchanged.

Out of scope: the Overview warning summary, record rows, linking behavior and relationship data.

## Capabilities

### Modified Capabilities

- `board-model`: Relationships shows records and counts without supplementary helper copy.

## Impact

- `src/components/ItemPanel.tsx`
- `e2e/hierarchy.spec.ts`
