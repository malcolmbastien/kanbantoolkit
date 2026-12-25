# Proposal

## Why

Flow stability still printed a "N of M weeks with movement finished at least as much as they
started" sentence beside the legend, adding copy a reader never needs to understand the net-flow
bars.

## What Changes

- Remove the weeks-with-movement summary sentence from Flow stability, keeping the net-flow chart,
  dates, net values and clearing/accumulating legend.
- Update browser coverage, guides and the capability spec.

Out of scope: changing the net-flow calculation or the stability domain metrics.

## Capabilities

### Modified Capabilities

- `metrics`: Flow stability omits the weeks-with-movement summary copy.
