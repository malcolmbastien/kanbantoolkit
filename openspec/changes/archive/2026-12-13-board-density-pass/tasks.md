# Tasks

Targets at 1280×800 on the demo board Atlas, measured by the scratch script `measure_h.mjs`
(height of the board's content; 714 px are visible): Full ≤ 1350, Summary ≤ 900, Compact ≤ 600,
Mini ≤ 420; first card at or above 130 px; no horizontal overflow in any flow.

- [x] 1. Name the board's measures as tokens in `src/index.css`; lower the two upper type steps. Verified by `legibility.test.ts` and typecheck.
- [x] 2. Stop a Compact row widening its column. Verified by the measurement: horizontal overflow 0 at Compact.
- [x] 3. Shrink the frame: bars, flow headers, column headers and their titles, gaps, per-level cell floors, the over-limit header on one line. Verified by the measurement and screenshots at 1280×800 and 1440×900.
- [x] 4. Move **Add card** / **Add initiative** into the column header, same accessible name, same cells, same levels. Verified by the e2e tests that press them.
- [x] 5. Shrink the cards at Full, Summary, Compact and Mini. Verified by the measurement and `Card.test.ts`.
- [x] 6. Review the result for contrast, focus and target size; keep the touch minimums. Verified by `a11y.spec.ts` and a look at every level.
- [x] 7. Run typecheck, lint, unit tests, spec:validate, docs:check, portable, build and the e2e suite; archive. Verified against the baseline failures.
