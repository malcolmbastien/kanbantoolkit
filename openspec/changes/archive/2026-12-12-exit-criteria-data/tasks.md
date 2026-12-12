# Tasks

## 1. Storage

- [x] 1.1 Add `lanes.kind`, `lanes.exit_criteria` and `items.criteria_checks` (migration 55) and raise `REQUIRED_SCHEMA`.
- [x] 1.2 Make kind and criteria safe at both lane write sites (`laneExtras`); validate a card's ticks.
- [x] 1.3 Read all three back; name the ticks in change events.

## 2. Behaviour

- [x] 2.1 Add `criteriaOf`, `openCriteria` and `toggleCriterion` to the domain; give a copied flow its own criterion ids.
- [x] 2.2 Add store actions `setLaneKind`, `setLaneExitCriteria` and `toggleCriterionCheck`.
- [x] 2.3 Kind and criteria in lane settings, the queue mark in the lane header, the Exit criteria section in the drawer.

## 3. Documents and checks

- [x] 3.1 Update `docs/data-model-v2.md`.
- [x] 3.2 Run typecheck, lint, tests, spec:validate, scan, portable and docs:check.
