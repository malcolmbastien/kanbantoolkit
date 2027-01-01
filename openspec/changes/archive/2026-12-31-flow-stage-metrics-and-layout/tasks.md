# Tasks

- [x] 1.1 Add pure stage-time summaries and open-card stage aging to the metrics domain, with unit tests for stage boundaries, legacy mapping, skips, blocked cards and thin samples.
- [x] 1.2 Verify unit tests with `npx vitest run src/domain/metrics.test.ts` (and new stage metrics test).
- [x] 2.1 Add Flow section state, URL query read/write and tests for default, round-trip and invalid values.
- [x] 2.2 Restructure `TeamFlowView` into the three sections while keeping the shared header, filters and existing panel attributes.
- [x] 3.1 Build the Stage cycle time panel and scatter stage split; verify it renders under the Cycle time section.
- [x] 3.2 Build the Aging WIP by stage chart and card list; verify markers, blocked state, empty history and card opening.
- [x] 3.3 Verify the Flow section navigation, new panels, phone layout and accessibility in targeted browser specs.
- [x] 4.1 Update `openspec/specs/metrics/spec.md`, `AGENTS.md` and `docs/reading-a-board.md`, then archive the change.
- [x] 4.2 Run `npm run typecheck`, `npm run lint`, `npm run spec:validate`, `npm run scan`, `npm run portable` and `npm run build`.
