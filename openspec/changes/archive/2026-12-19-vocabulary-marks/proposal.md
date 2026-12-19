# Proposal

## Why

Card types and tags that carry both a colour and an icon were drawn with a colour dot and the icon
side by side in lists, menus and pickers. The two marks say the same thing, and the doubled mark
made names sit further from their leading edge.

## What Changes

- Wherever a card type, initiative kind or tag is drawn as a vocabulary mark, an entry with a valid
  icon shows that icon in its own colour; the colour dot is shown only when there is no icon (or
  the icon is unknown). The two are never drawn together.
- Applies to Board settings read rows, card and bulk context menus, the drawer's type and tag
  pickers, filters, template previews, search results and bulk-bar summaries. Pickers that only
  showed a dot (the phone type sheet) now show the coloured icon too.

## Capabilities

### Modified Capabilities

- `board-model`: a vocabulary mark is either the icon in the entry's colour or its colour dot,
  never both.

## Impact

- `src/components/TypeIcon.tsx` (`VocabularyMark`), `BoardSettings.tsx`, `CardMenu.tsx`,
  `ItemPanel.tsx`, `BulkActions.tsx`, `FilterPanel.tsx`, `TagInput.tsx`, `TemplateEditor.tsx`,
  `BoardSearchView.tsx`
- Playwright settings, drawer, card-menu, multi-select, filters and design specs
- `docs/using.md`, `AGENTS.md`
