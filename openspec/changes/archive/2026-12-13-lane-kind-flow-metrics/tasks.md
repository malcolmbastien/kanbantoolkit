# Tasks

## 1. The mark

- [x] 1.1 `LaneKind` (`'queue' | 'active'`) and `Lane.kind` in `src/domain/types.ts`; `laneKindOf` / `effectiveLaneKind` in `src/domain/lanes.ts` (absent reads Active, nearest marked ancestor wins).
- [x] 1.2 Splits and added lanes inherit the parent's kind (`splitLane`, `addLane`); a `setLaneKind` domain act refusing initiatives-flow lanes.
- [x] 1.3 Unit tests: effective-kind walk, inheritance, the initiatives refusal.

## 2. Persistence and the stamp

- [x] 2.1 Migration `0057_lane_kind.sql`, `REQUIRED_SCHEMA` 57 and the schema comment.
- [x] 2.2 Server lane read/write/validate: a known kind is kept, anything else dropped to the default.
- [x] 2.3 Moves stamp `toLaneKind` in the store and on the server; `StageMove.kind` reads it back, unstamped moves reading Active.

## 3. The surfaces

- [x] 3.1 Lane settings: the Kind option on cards-flow lanes only (Queue / Active), wired to the store act.
- [x] 3.2 Lane header: the queue mark on a lane whose effective kind is Queue.
- [x] 3.3 Converter: Kanbanize flow types map onto the mark (activity → Active, queue → Queue); `lane_kind_dropped` retired.

## 4. The readings

- [x] 4.1 `inProgressAt`; lead = committed → stop, cycle = In Progress → stop, in `cardFlowReading`, `leadTimes`, `cycleTimes` and the scatter points.
- [x] 4.2 Flow efficiency = active-lane time over committed→stop in `flowStats`; its Flow-screens and drawer words follow.
- [x] 4.3 `backlogHealth` in `flowSummary` and its reading on the Flow screen, apart from the delivery figures.
- [x] 4.4 UI words: the drawer's Flow & History figures and the Flow screen's glossary state the new definitions.
- [x] 4.5 Unit tests across `metrics.test.ts` for the three readings; e2e for marking a lane Queue and the efficiency/backlog readings.

## 5. Docs and checks

- [x] 5.1 `docs/metrics.md` (definitions, decisions, Phase 3 item closed), `docs/using.md`, `AGENTS.md` lane rule.
- [x] 5.2 `npm test`, `npm run typecheck`, `npm run lint`, `npm run spec:validate`, `npm run scan`, `npm run portable`
- [x] 5.3 `npm run build`, `npm run docs:check`, `npm run smoke:node`, and the touched e2e specs
