# Proposal

## Why

Selecting an initiative in the Work map inspector listed only each person's name and the number of
initiatives they touched. A reader could not see how the person was connected to that initiative
or which cards they carried, while the Relationships tab already had the **Everyone involved**
reading that answers both questions.

## What Changes

- Show the initiative's **Everyone involved** reading in the Work map's selected-initiative
  inspector, using the same derived involvement data and list treatment as Relationships: direct
  and rolled-up people once, their assigned work beneath each name, and unassigned leaf work under
  **Unassigned**.
- Keep selecting a listed map person as the way to switch the Work map to that person's links;
  off-map people appear in the reading but are not selectable.
- Update browser coverage, guides and the Work map capability spec.

Out of scope: changing the Work map graph, node count or read-only interaction rules.

## Capabilities

### Modified Capabilities

- `work-map`: a selected initiative's inspector shows Everyone involved with each person's work.
