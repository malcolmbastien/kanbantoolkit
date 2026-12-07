# Design

## Context

The attention tiles already carry a `null` state that clears the filter. On a coordination board the same `null` also means “show every initiative in the table”, which made the tile read as **All initiatives**. The band needs a third state that means “all initiatives with any warning”.

## Goals / Non-Goals

**Goals:**

- Make the tile's words match what it does: filter to initiatives with a warning.
- Keep healthy initiatives visible in the default table.
- Keep the team board's existing All issues behaviour.

**Non-Goals:**

- Changing the attention rules or the thresholds.
- Making the attention filter replace the full Initiatives table by default.
- Persisting the filter.

## Decisions

- **`null` means no filter; `'all'` means all warnings.** The filter state becomes `AttentionKey | 'all' | null`. On a coordination board `null` is the default and shows every initiative; `'all'` narrows to rows whose attention list is non-empty. On a team board the All tile still sets `null`, because its list is already only rows with signals.
- **The All warnings count is `signalRows.length`.** It counts the initiatives the filter will show, not every initiative on the board. The default summary says how many are shown and how many need a look.
- **The tile toggles.** Choosing All warnings while it is active returns to `null`; the existing Clear filter button does the same. A signal tile still selects its own key.
- **No new state or rule.** The filtering is derived from the same attention rows; the only new value is the view-state sentinel `'all'`.

## Risks / Trade-offs

- The default band has no selected tile. That is deliberate: the table is showing every initiative, and the tiles are ways to narrow it.
- A board whose every initiative has a warning sees the same rows under All warnings and the default; the count still distinguishes “all initiatives” from “all warnings”.
