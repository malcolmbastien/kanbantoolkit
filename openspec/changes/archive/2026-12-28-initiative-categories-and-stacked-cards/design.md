# Design

- Rename the model vocabulary to `InitiativeCategory`, `initiativeCategories` and
  `initiativeCategoryId`; rename store actions and URL state (`planningCategoryId`,
  `timelineFilters.categoryId`, `category`, `tlcategory`) while reading legacy `kind`/`tlkind`.
- Replace the dropped-kind migration with a rename migration
  (`0072_initiative_categories.sql`) preserving tables, rows and foreign keys; persisted v50 renames
  old persisted fields in place.
- Restore category menus, settings/template rows, planning/timeline filters and dashboard badges
  under the Category label.
- Restructure the wide initiative `Card` root into a relative wrapper holding a bottom stacked
  sheet behind an inner rounded card; keep the existing progress, pips, tag, footer, warning,
  selection and drag behaviour. Add the image's target label and layers count pill, optional
  `CardHeader` category band, and a subtle bottom-stack shadow at Summary, without a coloured left
  accent border.
