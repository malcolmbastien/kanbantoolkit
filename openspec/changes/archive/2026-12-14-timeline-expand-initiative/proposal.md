# Proposal

## Why

The timeline shows the child window an initiative's descendants cover, but on a Team or Portfolio board the reader cannot see or open those child cards from it. A Program board's swimlanes already expand; the same expand control should let a reader see the child cards on any timeline and open one to adjust its dates.

## What Changes

- Team and Portfolio timelines list initiatives on their own rows with an expand control when they have descendants.
- Initiatives start folded; expanding shows dated child cards and nested initiatives on indented rows with guides, and a child row opens its existing panel to change dates.
- Program board swimlanes keep their current default-open behaviour.

## Capabilities

### Modified Capabilities

- `timeline`: Team and Portfolio timelines expand an initiative to its dated children.
