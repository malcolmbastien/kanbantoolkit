## ADDED Requirements

### Requirement: Portfolio surfaces use Soft Tint and Cap headers

Portfolio objective cards, the read-mode period summary and the editing period header SHALL wear
the Soft Tint + Cap style used on team-board cards: a 3px violet top cap over a soft violet strip
inside a uniform 1px border. They SHALL NOT draw the older 4px left-edge accent border.

#### Scenario: Objective cards match team-board headers

- **WHEN** a person opens a portfolio board
- **THEN** each objective card has a 3px violet top cap over its tinted header strip
- **AND** its left border is the same 1px hairline as its other edges, with no left accent stripe

#### Scenario: Period panels use the same cap

- **WHEN** a person reads the period summary or opens Edit objectives
- **THEN** the period summary and editing period header each wear a 3px violet top cap
- **AND** neither draws a left accent border
