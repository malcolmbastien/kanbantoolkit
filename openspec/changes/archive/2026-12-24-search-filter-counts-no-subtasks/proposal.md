# Proposal

## Why

Search dropdowns currently list every choice without saying how many matching items each one
holds, so a person cannot tell which choice will narrow the list usefully or whether a group has
any matches at all. Sub-task is also still offered in Search even though it is a reserved system
type rather than searchable work of its own.

## What Changes

- Show matching-item counts beside each choice in the Search filter dropdowns — Type, Person,
  Priority, Tag, Initiative, Age and Created — counted against the current query, stage and all
  other filters, ignoring only that field's own filter.
- Update counts when the query, stage or filters change; zero reads as 0 and counts are announced
  as item counts.
- Omit Sub-task items from Search results and counts, and remove Sub-task from the Search Type
  filter choices while keeping the type in the workspace vocabulary elsewhere.

Out of scope: counts on the Stage and Signals buttons, changing filter semantics, and removing
Sub-task from boards, cards or settings.

## Capabilities

### Modified Capabilities

- `search`: filter dropdowns show faceted matching counts, and Sub-task is excluded from Search
  results and Type choices.
