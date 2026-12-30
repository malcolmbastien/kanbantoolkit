# Design

`StageProgressBar` keeps its grouped continuous rendering as the default for drawer, dashboard and
portfolio readings. A `discrete` prop expands the same `StageCounts` into one span per delivery
item, in the existing Done → In Progress → Committed → legacy Backlog order. Each dash is
`flex-1` with a 2px gap and rounded ends at `h-1.5`, so the row fills the card line while each
item remains a countable increment. The container keeps `data-stage-progress`, its `role="img"`,
title and accessible name, and each dash keeps `data-stage-segment`, so the reading stays
testable and cannot drift from the percentage.
