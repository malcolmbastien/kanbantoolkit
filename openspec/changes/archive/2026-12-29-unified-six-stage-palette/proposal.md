# Proposal

## Why

Delivery progress was visually disconnected from the board columns: progress bars and chart marks
used colours users did not associate with a stage, and a slate Committed segment collided with
Discovery's Ideas family. A unified six-stage palette from Stitch (project
`448764971023719070`, **Unified Six-Stage Palette — Delivery & Discovery**) gives every stage one
family across columns and progress while keeping all six families unique across Discovery and
Delivery.

## What Changes

- Adopt Stitch's unified palette: Discovery Ideas plum/violet, Explore amber/gold, Ready to commit
  warm taupe; Delivery Committed calm slate, In Progress confident indigo, Done clear green.
- Give progress bars, pips, status dots, the Cumulative Flow diagram and dashboard chart marks the
  same six stage families in Stitch's lighter segment tones (`--color-chart-{ideas,explore,
  ready-to-commit,committed,in-progress,done}`), with Delivery progressing slate → indigo → green.
- Update Discovery and Delivery column surfaces, headers and borders, and the dark-theme role
  tokens and ramps (including restoring green) so both themes keep each stage's hue and contrast.
- Update tests, the stage-colour style guide, metrics/reading docs, AGENTS and the capability specs.

Out of scope: changing discovery chrome, layout, work semantics or any non-stage status colour
language (rose Blocked/WIP breach, amber warning pills, emerald success/health readings).

## Capabilities

### Modified Capabilities

- `board-model`: six unique stage colour families, unified progress segment tones, Delivery
  progress reads slate/indigo/green, and lane info offset ink follows the new stage hues.
- `discovery-flow`: Discovery columns use the new violet/amber/taupe surface, header and border
  tokens in light and dark themes.

## Impact

- `src/lib/colors.ts`, `src/index.css`, `src/dark.css`
- `src/components/Card.tsx`, `src/components/StrategyMap.tsx`
- `src/lib/legibility.test.ts`, `src/components/StageProgressBar.test.ts`, browser specs for
  hierarchy, discovery, card edges, design, dashboard, timeline, references and import
- `docs/stage-colour-style-guide.md`, `docs/metrics.md`, `docs/reading-a-board.md`, `AGENTS.md`
