# Tasks

## 1. The metric

- [x] 1.1 `flowEfficiency` on `FlowStats` (working ÷ total, absent at zero total); `flowEfficiencyOf` helper.
- [x] 1.2 `FlowSummary.flowEfficiency` as `{ n, median }` over the delivered sample.

## 2. The surfaces

- [x] 2.1 Flow & History tab: the efficiency line beside Waiting/Working/Finished.
- [x] 2.2 Flow screen: fifth stat in the strip (five equal tracks), glossary entry beside Lead/Cycle.

## 3. The proof

- [x] 3.1 Unit: per-card share (incl. the no-time case) and the summary median over a windowed sample.
- [x] 3.2 E2E: the stat on the Flow screen and the line in the drawer.

## 4. Checks

- [x] 4.1 `npm test`
- [x] 4.2 `npm run typecheck`
- [x] 4.3 `npm run lint`
- [x] 4.4 `npm run spec:validate`
- [x] 4.5 `npm run scan`
- [x] 4.6 `npm run portable`
- [x] 4.7 `npm run build` and the metrics/drawer e2e specs
