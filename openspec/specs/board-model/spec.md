# board-model Specification

## Purpose

Defines the fixed shape every board's work is read through: typed stages, flows, placements and rollups.

## Requirements

### Requirement: Every flow has four fixed stages

A board SHALL have exactly one top-level column for each of Backlog, Not Started, In Progress and Done in every flow. A split SHALL refine a stage into cells without adding another stage.

#### Scenario: A stage is split

- **WHEN** a team splits In Progress into Dev and Test
- **THEN** both cells still read as In Progress
- **AND** the board still has one In Progress section

#### Scenario: The top-level stages cannot be added or removed

- **WHEN** a person edits a board's flows
- **THEN** the four stage columns remain fixed
- **AND** refinement happens by splitting a column

### Requirement: A card is one item with one placement per board

A card SHALL keep its identity, history and relationships when it moves. Its board and cell SHALL be a placement, not a copy of the item.

#### Scenario: A card moves between cells

- **WHEN** a card moves from Backlog to Dev
- **THEN** it is the same card with the same id and history
- **AND** its placement now names the Dev cell

#### Scenario: A card is on two boards

- **WHEN** the same card is placed on two boards
- **THEN** each board has its own placement
- **AND** editing the card on one board is visible on the other

### Requirement: An initiative's section is derived from its work

An initiative's status and section SHALL be derived from the rollup of the leaves below it. They SHALL NOT be fields a person enters.

#### Scenario: The work below moves

- **WHEN** every leaf below an initiative reaches Done
- **THEN** the initiative reads as Done without a status edit

#### Scenario: The work is partly under way

- **WHEN** one leaf below an initiative is In Progress and another is Backlog
- **THEN** the initiative reads as In Progress
- **AND** the Backlog leaf still counts in the rollup's size

### Requirement: An initiative has no estimate of its own

An initiative's size SHALL be the sum of the sizes of the items below it. An estimate SHALL NOT be accepted on the initiative itself.

#### Scenario: An initiative is given an estimate

- **WHEN** a caller tries to write an estimate on an initiative
- **THEN** the field is refused
- **AND** a card's own estimate remains available
