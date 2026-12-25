# Proposal

## Why

A team lead needs a quick read of who is working on what across a team board: which initiatives
are moving, who is allocated across several pieces of work, and which people are connected through
the cards beneath them. The board itself shows cards in columns; it has no single view of the
people behind its initiatives.

## What Changes

- Add a read-only **Work map** view for **team boards** between **Flow** and **Archive**, at
  canonical `?view=workmap`, with phone access under **More**.
- Derive the map from existing work: live initiatives placed on the board and people assigned to
  an initiative or to a live card rolling up beneath it. Cards stay abstracted and never become
  nodes; a card with no initiative ancestor contributes nothing; archived work is excluded;
  repeated assignments are one connection; removed accounts read **Former member**.
- Offer equivalent **Map** and **List** readings with search, selection, a read-only inspector,
  deterministic layout, pan/zoom/fit, an empty state, and a phone default of List.
- Add the domain derivation, layout, lazy view, URL/store/navigation wiring, tests, guide and
  capability spec. No workspace field, schema change, migration or saved layout.

Out of scope: program and portfolio work maps, editing assignments or work from the map, card
nodes, dependency or tag edges, and showing people who only work on cards with no initiative
parent.

## Capabilities

### New Capabilities

- `work-map`: the team board's read-only map and list of initiatives and the people connected to
  them through direct or rolled-up assignment.
