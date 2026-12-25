# Proposal

## Why

An initiative's Relationships tab already lists the work below it, but not the people behind that
work. A reader has to scan the individual cards and initiative assignments to answer who is involved
in the initiative as a whole.

## What Changes

- Add an **Everyone involved** section to an initiative's Relationships tab, directly after
  **Breaks down into**.
- The section is one plain aggregate list, not a map, graph or view toggle:
  - one row per person assigned directly to the initiative or to any work item below it, at any depth,
  - direct people are marked **Direct**; people only on work below are marked **Via cards**,
  - each person's assigned work items are listed beneath their name,
  - work below with nobody assigned is listed under **Unassigned**.
- The list is derived from existing assignments and decomposition edges; nothing new is persisted.
- Update tests, the Relationships guide and the shared specs.

Out of scope: the separate read-only Work map board view (still a mockup), cards, and anything that
edits assignments from the list.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: an initiative's Relationships tab includes a derived **Everyone involved**
  list after its direct children.
