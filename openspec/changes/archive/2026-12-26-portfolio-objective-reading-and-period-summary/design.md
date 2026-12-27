# Design

`portfolioHeatmap` already derives coverage, rollup, health and key results per objective. Its
health flags now carry a cause per serving initiative (id, title, rule label and why) so the
objective card can name the work behind an At risk or Watch reading without a second scan of the
health rules.

`FocusPeriod` and period phases live in `src/domain/periods.ts` (`focusPeriod`, `periodPhase`) on
top of the existing `periodProgress` UTC-day reading. `src/lib/periodStatus.ts` owns the shared
phase labels/chips and `periodTimeReading` wording, so the top summary, period headings, glance
cells and `PeriodToolbar` say the same thing.

`periodPortfolioSummary` folds the period's heatmap rows into objective, key-result, distinct
serving-initiative and health counts with no new stored data. `PortfolioPeriodSummary` draws the
top banner; `ObjectiveReading` draws the card strip from its row; `StrategyMap` passes the same
rows to all three surfaces.
