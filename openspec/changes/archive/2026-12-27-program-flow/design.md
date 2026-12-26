# Design

The program overview is a comparison surface, so it reads each linked workflow independently rather
than reusing the team board's single-board chart screen. The route and view state are the existing
Flow view: `?board=<program>&view=flow&range=<weeks|all>` opens it on a program and still lands on
the board on a portfolio, whose store guard refuses Flow.

`src/domain/programFlow.ts` holds the pure reads: active linked workflow resolution, card record
selection for one cards flow on its owner board, and the two summary builders. Cards reuse
`flowSummary`, `deliveredSince`, `flowRecordFromMoves` and `blockedSpans`; initiatives reuse the
Planning view's `planningInitiatives`, `planningRecords`, `planningDelivered` and
`planningDeliveryStats`. The view fetches workspace movements once, merges them with local item
logs by entry id (the Planning view's history pattern), and renders grouped cards and initiatives
workflow summaries. Nothing is stored or written.

The UI stays in the lazy Flow chunk: `MetricsView` chooses the team screen or `ProgramFlowView`
from the board type, so the first download does not import the metrics module. Mobile follows the
same responsive two-column-to-five-column metric grid as the team header.
