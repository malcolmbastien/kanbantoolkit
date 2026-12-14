# Tasks

## 1. The mark on templates

- [x] 1.1 `TemplateLane.kind`; `templateSetLaneKind` refusing initiatives flows; `effectiveTemplateLaneKind` walking `parentKey`; kind through the slim bridge (`unslim`).
- [x] 1.2 `lanesFromTemplate` and `templateFromBoard` carry the mark.
- [x] 1.3 Unit tests: the domain acts, the effective walk, template↔board carry in both directions.

## 2. Dynamic inheritance

- [x] 2.1 Split/add/insert stop copying the mark onto created lanes; the ancestor walk is the only inheritance, on boards and templates alike.
- [x] 2.2 Tests for the parent/child matrix: marked-before-split and marked-after-split read the same; own mark wins; re-marking the parent re-reads unmarked descendants.

## 3. Persistence and surfaces

- [x] 3.1 Migration `0058_template_lane_kind.sql`, schema 58; template-lane read/write/validate/canonical carry known kinds only.
- [x] 3.2 Template editor: the Kind option on cards flows, the queue mark in the lane header.
- [x] 3.3 E2E: marking a template lane Queue survives save and arrives on a board made from it.

## 4. Docs and checks

- [x] 4.1 `docs/metrics.md` open question resolved, `docs/data-model-v2.md`, `AGENTS.md` lane rule.
- [x] 4.2 `npm test`, `npm run typecheck`, `npm run lint`, `npm run spec:validate`, `npm run scan`, `npm run portable`
- [x] 4.3 `npm run build`, `npm run docs:check`, `npm run smoke:node`, and the touched e2e specs
