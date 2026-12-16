## ADDED Requirements

### Requirement: A workflow carries a colour and optional icon

Every board flow SHALL have a mark colour and MAY carry one icon from the curated set. In **Edit
layout** its header SHALL offer colour and icon pickers beside its name. Choosing SHALL update the
mark at once and save with the design, without changing its name, columns, placements, rollups,
WIP, filters or metrics. A flow without an icon SHALL draw a coloured dot; one with an icon SHALL
draw that glyph in its colour instead. Unknown values SHALL fall back to the defaults.

#### Scenario: Choosing a workflow mark

- **WHEN** a person in **Edit layout** chooses Rose and the Bug icon for a workflow and saves
- **THEN** the workflow header shows the bug in rose, before and after a reload
- **AND** the workflow's columns and work are unchanged

#### Scenario: No icon

- **WHEN** a workflow carries no icon
- **THEN** its header draws a coloured dot in its mark colour

### Requirement: Templates preserve a workflow's mark

A template SHALL keep each flow's colour and icon, and a board made from it SHALL carry the same
mark.

#### Scenario: A template

- **WHEN** a team saves a board with a coloured, icon-bearing workflow as a template and makes a
  board from it
- **THEN** the new board's workflow carries the same colour and icon
