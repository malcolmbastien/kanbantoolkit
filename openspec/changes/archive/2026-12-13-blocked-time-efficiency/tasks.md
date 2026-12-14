# Tasks

- [x] 1.1 `blockedSpans` pairing in `metrics.ts` (first block wins, open block left open, clamped at creation); `cardFlowReading` reuses it for blockedMs/currentBlockMs.
- [x] 1.2 `FlowRecord.blocked` populated by `flowRecord` and accepted by `flowRecordFromMoves`; `flowStats` excludes blocked overlap from active credit (merged spans, no double subtraction).
- [x] 1.3 Server movements select `to_lane_kind` and return blocked/unblocked entries for the board; client types and merge sites pass spans into both records (Flow screen and drawer).
- [x] 1.4 Unit tests: blocked-in-active halves efficiency, blocked-in-queue changes nothing, open block clamps at stop; server test for the movements payload. Targeted e2e for the drawer figure wording.
- [x] 1.5 Docs/UI words: glossary, drawer line, `docs/metrics.md`.
