# Proposal

## Why

External dependency blockers on the Work map used the same amber accent as the Discovery group, so
the two readings competed visually. Selecting an external blocker also showed only its team,
stage, owners and chain, with no item description, priority, dates or direct way to open the
blocker or related work.

## What Changes

- Render external dependency nodes, dependency edges, list sections and legends in a red/rose
  accent on team Work maps, and use the same rose dependency accent for Program Work map team
  dependency edges and rows; keep Discovery amber.
- Expand the external blocker inspector with description, priority, target start/end, due date,
  blocked reason and external link when present.
- Add an **Open blocker** action to the blocker inspector and open actions on **Waits on** and
  **Required by** rows so related work opens in the normal drawer without leaving the map.
- Update domain/browser coverage, guides and the Work map capability spec.

## Capabilities

### Modified Capabilities

- `work-map`: external dependency red accent and richer blocker details with open actions.

## Out of Scope

- Editing blockers or links from the Work map.
- Changing Discovery's amber styling.
- Adding external dependency detail panels to unrelated board views.
