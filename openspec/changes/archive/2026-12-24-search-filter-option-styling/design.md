# Design

Add `SearchFilterMenu` in `BoardSearchView`: a trigger button with the same field wrapper and
`data-search-filter` hook as `FilterSelect`, and a fixed-position portal listbox clamped to the
viewport like the bulk bar's `TriageSelect`. Options carry an optional leading `ReactNode`; the
trigger shows the selected option's leading mark and label, and the listbox marks the selected
choice with `aria-selected` and a check. The trigger's accessible name includes the field and the
selected visible label (`Filter by type: Bug`).

Marks use the existing vocabulary helpers:

- Type: `VocabularyMark` with the type's icon/colour and `swatch="type"`; None draws the bare minus.
- Initiative: `initiativeTypeById(boards, initiative.initiativeTypeId)`; when absent, fall back to
  the item's Initiative issue type mark.
- Priority: `PRIORITY_META[priority]` icon in its `dot` tone, wrapped with `data-priority-icon`.
- Tag: `VocabularyMark` with the tag's icon/colour and `swatch="tag"`.

Age and Created remain native selects. Escape, outside click, scroll and resize close a menu;
choosing an option applies the value and closes it.
