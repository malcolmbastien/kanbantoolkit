# Tasks

## 1. Storage

- [x] 1.1 Add `lanes.exit_criteria` and `items.criteria_checks` (migration 60) and raise `REQUIRED_SCHEMA`.
- [x] 1.2 Make criteria safe at both lane write sites (`laneExtras`); validate a card's ticks.
- [x] 1.3 Read both back; name the ticks in change events.

## 2. Behaviour

- [x] 2.1 Add `criteriaOf`, `openCriteria`, `toggleCriterion` and `withFreshCriterionIds`; give copied lanes and boards fresh criterion ids.
- [x] 2.2 Add store actions `setLaneExitCriteria` and `toggleCriterionCheck`.
- [x] 2.3 Exit criteria in lane settings, and the Exit criteria section in the drawer.

## 3. Documents and checks

- [x] 3.1 Update `docs/data-model-v2.md` and merge the capability delta into `openspec/specs/`.
- [x] 3.2 Run typecheck, lint, tests, spec:validate, scan, portable and docs:check.
