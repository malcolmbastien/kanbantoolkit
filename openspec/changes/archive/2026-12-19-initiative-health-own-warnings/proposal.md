# Proposal

## Why

The dashboard's **Health** column only showed findings about the work below an initiative, while
the side drawer also warned about the initiative itself. Most visibly, an initiative whose own
target start date had passed while it had not begun showed **Late start** in the drawer but read
**On track** — with no warning — under Health.

## What Changes

- Add the initiative's own warnings to `initiativeHealth` so the drawer and the dashboard Health
  column render one list with the same labels, reasons and tones: **Blocked**, **Overdue**,
  **Due soon**, **Late start**, **Due before target** and **N depends on it**, alongside the rollup
  findings. Own warnings count toward the Health level and are suppressed on completed/archived
  initiatives.
- An initiative's own past target start on a Backlog or Not Started initiative raises **Late start**
  in the Health column (distinct from the **N late start** flag for cards below).
- Keep card faces reading only the rollup findings plus their existing own vocabulary, so this does
  not duplicate compact-card marks.

## Capabilities

### Modified Capabilities

- `dashboard-health`: the Health column and the drawer share all initiative warnings, including
  the initiative's own late start.
- `card-alerts`: **Due before target** also appears in the dashboard Health column for initiatives.

## Impact

- `src/domain/health.ts`, `src/domain/due.ts`, `src/components/item-panel/useItemWarnings.ts`,
  `src/components/ItemPanel.tsx`, `src/components/BoardSummary.tsx`, `src/components/childSymbols.ts`,
  `src/domain/warnings.ts`
- Unit and dashboard Playwright tests, `docs/warnings.md`, `AGENTS.md`
