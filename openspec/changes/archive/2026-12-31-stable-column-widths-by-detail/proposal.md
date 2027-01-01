# Proposal

## Why

Switching the Team Atlas board from Full to Summary resized columns because each card detail level
had its own minimum leaf width. Detail changes what a card draws; it should not reflow the board.

## What Changes

- Share one 280px leaf floor across Compact, Summary and Full.
- Keep Mini's smaller 112px tile floor.
- Assert both workflows keep their column widths when switching Full, Summary and Compact.

## Capabilities

### Modified Capabilities

- `board-model`: column geometry is stable across card detail levels.

## Impact

- `src/domain/boardDetail.ts`, board detail unit and browser tests, docs and `AGENTS.md`.
