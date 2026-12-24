# Proposal

## Why

The application's first download is still a single large JavaScript chunk, and the build warns about
large dynamic chunks. Some screen code that is only opened by an action or a rare URL still loads
with the first board. There is no regression ceiling on the first download after the previous check
was removed.

## What Changes

- Split conditional board and load-test code out of the first download: the connections overlay
  loads only while a connections lens is active, column properties loads only when opened, and the
  stress-board generator loads only when a stress board is requested.
- Reintroduce a first-download budget check (`npm run size`) that reads Vite's manifest, follows
  the entry's static imports, fails above a measured compressed ceiling, and reports the largest
  dynamic chunks.
- Add the size check to the build CI workflow and local CI script, and document the measured
  before/after and budget in `docs/performance.md`.

Out of scope: changing any user-visible behaviour, the data model, the editor's rich-text feature
set, or adding new dependencies.

## Capabilities

### Modified Capabilities

None — this is a build/performance refactor with no observable behaviour change.
