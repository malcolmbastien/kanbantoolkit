# Proposal

## Why

The Program dependency node counted derived dependency edges per program initiative rather than the
actual item-to-item dependencies a person sees in the inspector. Nested program initiatives sharing
the same team work multiplied the count: three visible dependencies showed as four.

## What Changes

- Count unique item-to-item dependency links behind a team pair and direction, ignoring copies created
  for each program initiative that contains the same work.
- Use that unique count on the **Dependencies** map node, its accessible name, the dependency
  inspector total and the team inspector dependency rows.

## Capabilities

### Modified Capabilities

- `work-map`: Program dependency counts reflect unique item dependencies, not per-initiative edge copies.

## Out of Scope

- Changing how program initiatives list their work or how dependency edges are laid out.
