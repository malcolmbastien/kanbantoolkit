# Design

- `ConnectionsLinks` is mounted by `BoardView` only while `connectionsOn[boardId]`,
  `connectionScopeId` or `boundaryId` makes the lens active. Make it a lazy component behind
  `Suspense fallback={null}`, conditional on that active state, so the overlay code is fetched
  when the lens is first used.
- `LaneSettings` lives beside `LaneInfo` today; split the popover component into its own module
  and lazy-load it in `LaneBox` and `BoardSummary` with a null fallback while open. `LaneInfo`
  stays static because its hover button is always in lane headers.
- `addStressBoard` dynamically imports `domain/stressBoard`; its store action becomes async and the
  URL hook fires it without awaiting. Unit tests await it. The normal demo never fetches the
  generator.
- `scripts/bundle-size.mjs` mirrors the old manifest walk: resolve only `app/index.html`'s static
  imports, gzip each file, compare to `LIMIT_KB` in tenths of a KB, and print the largest excluded
  dynamic chunks. The ceiling is set from the measured build with a small gzip-variance headroom
  and the reason recorded in the script, as before.

No UI layout, copy, routes or persistence change.
