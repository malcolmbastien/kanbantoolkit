# Design

`planningSection.ts` defines the three section ids and the silent `plan` default; the store and URL
carry `planningSection` like `flowSection`, with `section=` shared on Planning links. New pure
functions in `initiativePlanning.ts` extend `InitiativePlanRecord` with the initiative's existing
`targetStartDate`/`targetEndDate`/`dueDate`, then derive `planningTargetDate`/`planningTargetAt`,
`initiativeTargetRisk`, `planningHorizon`, `planningTargetDemand`, `planningCommitments`,
`planningOpenSeries` and `planningDeliveryByPeriod` without storing any plan state.

`PlanningView` keeps its shared header and adds section tabs. The Plan section holds the forecast
(two cards plus the view-only scope picker), Capacity vs demand and the equal-height Target-date
risk / Planning gaps pair. Open initiatives holds the sortable risk table and the
InitiativeAgeChart / CommitmentsDeliveriesChart pair. History holds throughput, the
DeliveryTimeByPeriodChart / distribution pair and the delivered list. All pairs use the same
flex/h-full panel pattern as Flow so shorter content stretches to the shared row height.
