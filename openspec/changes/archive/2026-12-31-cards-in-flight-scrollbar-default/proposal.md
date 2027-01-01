# Proposal

## Why

Cards in flight should show its scrollbar from the start and hold every in-flight card in that
scrolling area, rather than hiding the rest behind a View all toggle.

## What Changes

- Show every in-flight card in a fixed five-row-height list with the scrollbar visible by default.
- Remove the View all toggle and keep the paired WIP and age panel fixed.

## Capabilities

### Modified Capabilities

- `metrics`: Cards in flight scrolls all in-flight cards from the start.

## Impact

- `src/components/metrics/WorkInProgressCharts.tsx`, `e2e/metrics.spec.ts`, docs and metrics spec.
