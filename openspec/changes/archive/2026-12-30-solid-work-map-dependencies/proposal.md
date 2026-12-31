# Proposal

## Why

Dashes on the Work map mean Discovery work that comes before delivery. External dependency blockers
and team-to-team dependencies are live delivery work, so dashed edges and blocker frames implied a
pre-delivery state they do not have.

## What Changes

- Render team Work map external dependency edges and external blocker nodes/list rows/legend as
  solid rose/red work rather than dashed.
- Render Program Work map team dependency edges and their legend line as solid rose work.
- Keep dashed styling on the amber **Discovery** group, its list card, overview row and legend.

## Capabilities

### Modified Capabilities

- `work-map`: external and team dependencies draw as solid rose work; dash stays reserved for
  Discovery.

## Out of Scope

- Dependency colours, node positions, inspectors, link rules or Discovery styling.
