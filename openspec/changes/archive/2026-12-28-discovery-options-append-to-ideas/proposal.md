# Proposal

## Why

A board canvas sorted placements by explicit rank with older unranked placements treated as last.
Seed and migrated discovery options predate explicit ranks, so a newly added option (ranked after
the existing count) sorted above them and appeared at the top of Ideas instead of the bottom.

## What Changes

- Render each lane's placements with the same `placementsInOrder` rule the store uses, so an
  unranked placement keeps its arrival slot and a new option appends below it.
- Cover the new-option order in the Discovery browser test.

## Capabilities

### Modified Capabilities

- `discovery-flow`: creating an option in Ideas appends it below the options already there.
