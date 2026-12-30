# Performance notes

Performance work starts with a measurement and a decision, not a refactor. This page records what
is measured, how, and the decisions that follow.

## What is gated

- **The first download.** `npm run size` reads Vite's manifest, follows the entry's static
  imports, and fails above **243 KB** compressed. It also names the largest dynamic chunks, so a
  screen that quietly doubles is visible without becoming a second ceiling. The measured first
  download fell from **226.4 KB** to **220.2 KB** after the connections overlay, column-properties
  popover and stress-board generator were split off the entry path; later board affordances, the
  saved-view/timeline reading state, scheduling seams, warning references, the discovery flow and
  initiative identity took it through **224.1 KB**, **231.2 KB**, **232.5 KB**, **233.1 KB** and
  **240.1 KB**, then **242.7 KB** with the Quiet Two-Tier navigation menus, program primary band
  and discrete initiative progress within the 243 KB ceiling (the Work map and Timeline editor
  surfaces stay lazy chunks). A raise is a deliberate edit to the comment in
  `scripts/bundle-size.mjs`, with a reason.
- **A 1,000-card board.** `e2e/detail.spec.ts` loads the stress board at Mini and expects more than
  800 tiles to draw without windowing. It is a usability floor, not a timing benchmark.

## What is measured, not gated

```bash
npm run bench:reads -- 5000     # whole-workspace vs targeted server reads
npm run bench:health -- 1000    # health with a model per initiative vs one shared model
```

Both print a median of three runs. Put the before/after numbers in the task or pull request; a
number nobody recorded is a claim, not a measurement.

## Profiling a large board

The stress board is generated in the browser: `?board=stress-board&stress=<cards>`. It is a load
test, not demo data, and **Reset** removes it.

```bash
npm run build
npx playwright test e2e/detail.spec.ts --project=chromium
# Or, for a trace of a specific run:
npx playwright test --trace on
```

Record, at 1,000 and 5,000 cards, at Full, Summary and Mini:

- time to first card and time to the board being interactive;
- long tasks (Performance panel) while switching detail and scrolling;
- drag responsiveness: the gap between pointer move and the card following it;
- memory after the board settles, and after visiting the dashboard and returning.

## Switching detail on a huge board

A card face is rebuilt when detail changes; there is no windowing, so the 800-item review board
rebuilds about 18,000 nodes for Summary and 25,000 for Full. The card roots therefore carry **no
CSS `transition`**: Tailwind v4's `transition` includes `display` and `content-visibility`, and
leaving it on every card made a detail switch spend 300–600 ms in browser style/layout work. Without
it, the same switch measured about 200 ms for Summary and 250 ms for Full in the production build
(80–150 ms for Mini). The remaining cost is React/DOM creation; any further step needs lazy or
windowed card faces, which the decision below still reserves for a profile that justifies the
find-in-page, focus and drag trade-offs.

## The decision on windowing

**No lane windowing yet.** A full board renders every card. Windowing is not a free optimisation: it
breaks find-in-page, makes keyboard focus order depend on scroll position, and complicates a drag
whose target is outside the window. The 1,000-card Mini test is the current evidence that the board
is usable without it. Add windowing only when a profile above shows a long task that scrolling cannot
avoid, and design the keyboard and drag fallbacks in the same change.

For a repeatable profile of the board itself:

```bash
PERF=1 npx playwright test e2e/stress.spec.ts --project=chromium --reporter=line
```

That reports time to usable, cards drawn and DOMContentLoaded at 5,000 cards. It prints; it does not
gate. The last run on a development machine: **usable in 9.0 s, 1,784 Full cards drawn, DOMContentLoaded
47 ms**. The generator also makes initiatives and filed-away work, which the board does not draw as
cards; the number is the population the board actually rendered, not the generator's input.

The same rule applies to persistence. The browser keeps the workspace in `localStorage`, and the
storage layer already surfaces a quota failure rather than losing writes. Measured by
`npm run bench:storage`, with history excluded because the client reads it on demand:

| Cards | Serialized | Write | Read |
| --- | --- | --- | --- |
| 1,000 | 0.84 MB | 4 ms | 3 ms |
| 5,000 | 3.88 MB | 15 ms | 12 ms |
| 10,000 | 7.74 MB | 24 ms | 24 ms |

**The decision:** `localStorage` stays the primary copy of a demo and the cache of an instance. It
is comfortably inside a typical 5 MB origin at 1,000 and 5,000 cards; at 10,000 the slice alone is
over that quota. A static demo at that size is not the product's target — an instance keeps the
workspace on the server and this slice is a cache — and the escape hatch is the workspace export.

Moving the primary copy to IndexedDB is a behaviour change for sync, snapshots and backup, so it
waits for a measured need, not a hunch. The threshold is recorded rather than guessed: a slice that
approaches 4 MB, or a hydration that takes longer than the board's first paint, is the point to
prototype the hybrid behind `repository.ts`.

## Server reads

The API reads what an operation returns: board, attention, summary, people and search do not load
card history, and search matches notes in SQL. `scripts/bench-reads.ts` is the repeatable check. At
2,000 cards and 10,000 notes the whole-workspace read fell from 25.1 ms to 4.6 ms without history,
and matching notes cost 5.8 ms.

Initiative health reads one indexed `BoardModel` per graph revision. At a 300-card stress board, 28
initiatives take 5.2 ms with one shared model and 25.6 ms rebuilding it per initiative.
