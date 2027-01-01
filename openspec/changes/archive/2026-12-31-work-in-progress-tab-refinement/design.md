# Design

`CardsInFlight` lives in `WorkInProgressCharts.tsx` and consumes the same `stageAging` entries and
`stageTimeSummaries` p85 values as the Aging WIP chart. Its first page is five rows, sorted by age
in stage descending; **View all** toggles the full list. Each row is a button opening the card
drawer and its bar is scaled to the larger of the card's age and the stage p85.

`WipAging` uses the window's weekly `buckets` directly with `wipAgeSeries`, never daily buckets, so
the paired 5-column card stays legible. Its summary uses `aging(records, now)` to match the chart's
clock. `Panel` accepts a `bodyClassName` so both paired panels can stretch their flex column to the
shared row height.
