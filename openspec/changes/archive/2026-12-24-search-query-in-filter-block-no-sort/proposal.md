# Proposal

## Why

The Search query is applied to the same filter set as the type, person and other properties, so a
separate box above the filters hides that relationship and leaves **Clear filters** disconnected
from the words it now clears. Sorting by title or newest adds little to a filter-narrowed review
table and competes with the filters for attention.

## What Changes

- Fold the Search query box, its result summary and keyboard hint into the filters block alongside
  the search properties, with the query counted as an active filter.
- Keep **Clear filters** at the top of that block above the search field, and make it clear the
  query, property filters and stage while leaving saved filters stored.
- Remove the sort preference and always keep results ordered by relevance. The summary no longer
  says how they are sorted.
- On a phone keep the query field visible while the filter controls fold behind the **Filters**
  toggle.

Out of scope: changing search matching, saved-filter behavior or the results table columns.

## Capabilities

### Modified Capabilities

- `search`: the query lives in the filter block, Clear filters clears everything, and sorting
  preferences are removed.
