# Proposal

## Why

Program boards coordinate the initiatives teams deliver, but their Work map was absent. A program
reader needs a team-level map of how the teams connect to the program board's own initiatives and
to each other through live dependencies, without dropping into individual people.

## What Changes

- Offer the read-only **Work map** view between **Flow** and **Archive** on program boards as well
  as team boards; a portfolio still offers none.
- Add a pure Program Work map model: nodes are the program board's own live initiatives plus live
  team boards carrying live delivery work beneath those initiatives; contribution edges link each
  team to the program initiative it serves and cross-team dependency edges link teams (or a
  program initiative) to the team owning awaited work, following upstream chains with a cycle
  guard.
- Exclude linked boards' own initiatives as top-level nodes unless they are program-owned, exclude
  archived work and sub-tasks, and exclude all people/assignees from nodes, edges, list and
  inspectors.
- Add the Program Work map view with Map/List readings, search, selection, team and initiative
  inspectors, an **Open initiative** action for program initiatives, empty state, phone access and
  shared layout; update tests, guides and the Work map capability spec.

## Capabilities

### Modified Capabilities

- `work-map`: Program boards offer a team-level Work map connecting teams to the program's own
  initiatives, with no individual people.

## Out of Scope

- A Portfolio Work map.
- Showing individuals or assignees on a Program Work map.
- Editing dependencies, teams or initiatives from the map; a program initiative still opens its
  normal drawer for any permitted edits.
- Changing team board's Work map beyond its cross-team dependency chains change.
