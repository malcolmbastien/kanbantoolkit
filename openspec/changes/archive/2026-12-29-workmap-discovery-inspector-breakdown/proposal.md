# Proposal

## Why

Selecting the Work map's **Discovery** group currently shows only its people and a total live option
count. A reader cannot see which discovery options each person is shaping, so the sidebar names
people without breaking down the work they are assigned to.

## What Changes

- Carry each live discovery option's title, stage and assignees in the Work map's Discovery node,
  in placement order.
- In the selected **Discovery** inspector, list each connected person as a selectable row with the
  live options assigned to them beneath their name, showing each option's title and stage; gather
  live options with nobody assigned under **Unassigned**.
- Keep the Work map canvas, List card and board overview abstract: still one Discovery group, no
  option nodes and no option titles there. A person's own inspector keeps one Discovery connection
  row with its live option count.

Out of scope: editing assignments, opening option drawers from the Work map, changing delivery
initiative connections, or changing search matching for option titles.

## Capabilities

### Modified Capabilities

- `work-map`: the selected Discovery group inspector breaks options down by person and unassigned
  work while the map and list readings stay abstract.
