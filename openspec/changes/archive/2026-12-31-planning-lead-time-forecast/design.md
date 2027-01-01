# Design

`planningWindow.ts` now defines 6/12/24 calendar months; `planningWindowStart` returns the first
day of the oldest included month, and `planningBuckets` returns month-end boundaries with the
current partial month ending at `now`. History functions (`planningThroughput`,
`planningMonthDelivered`, `planningCommitments`, `planningOpenSeries`,
`planningDeliveryByMonth`) filter by the bucket's calendar month. `planningFutureMonths` supplies
six month ends for the target timeline; `planningTargetDemand` and
`planningForecastFinishCounts` count target and forecast dates by month.

Forecasts no longer accept period throughput. `forecastInitiativesWhen(records, deliveryTimes,
now)` and `forecastInitiativeCapacity(records, deliveryTimes, now, until)` share a seeded
lead-time simulation: for each open record, sample a delivered duration greater than elapsed time
since commitment (fallback: one p85 tail when none survive), yielding finish timestamps per trial.
When-all-done takes the latest finish per trial; capacity counts finishes on or before the date.
Outcomes carry per-initiative p50/p85/p95 finishes, chance by target and a `pastHistory` flag.
Three delivered initiatives are the minimum sample; unknown commitment, no scope, no history and a
past plan date refuse with plain reasons.

`TargetTimelineChart` replaces `CapacityDemandChart`; throughput is a monthly history chart without
a capacity line; `DeliveryTimeByMonthChart` replaces the period chart. PlanningView shows forecast
p50/p85 and chance-by-target on open rows when the forecast answers, and warns when current open
WIP exceeds the historical monthly average. No period/interval wording appears in the UI.
