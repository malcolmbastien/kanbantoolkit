# Design

In `BoardSearchView`'s desktop table, replace the **Item** header with **Type** and **Name**. The
Type cell is a fixed-width, non-wrapping column carrying only the type badge, aligned under the
header. The Name cell carries the title button, the **Blocked** badge when present, and the
`MatchSnippet` beneath the title row, with the same `max-w-[420px]` cap as before. The table gets a
little more minimum width for the extra column; the horizontal-scroll wrapper is unchanged.

The phone `RowList` already names the row with the title and puts type/status in its meta line, so
it needs no change.
