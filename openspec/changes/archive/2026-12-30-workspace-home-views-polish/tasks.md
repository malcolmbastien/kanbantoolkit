# Tasks

## 1. Board library polish

- [x] 1.1 Make category and label clicks mutually exclusive single selections that replace the Workspace Home title; update store, URL state and rail navigation.
- [x] 1.2 Add aligned category and label counts in the rail, including Today's all-issues and red overdue/blocked counts.
- [x] 1.3 Remove the board List view, its component and the `layout` URL state; render cards only.
- [x] 1.4 Restyle template cards as compact, distinct dashed-indigo design-sheet cards and remove template counts.
- [x] 1.5 Redesign reading cells so labels wrap without truncation and portfolio labels such as **No coverage** fit.

## 2. Docs, specs and verification

- [x] 2.1 Update `docs/using.md`, `AGENTS.md` and OpenSpec deltas for selections, rail counts, cards-only and templates.
- [x] 2.2 Update browser and unit coverage for title replacement, single labels, aligned counts, Today rail counts, no List and compact templates; keep phone audits green.
- [x] 2.3 Run typecheck, lint, unit tests, spec validate, docs check, scan, portable, build/size/site/smoke and the full Playwright matrix.
