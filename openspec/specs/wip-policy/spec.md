# wip-policy Specification

## Purpose

Defines how a cards flow's WIP limits read and when they hold, refuse or only warn about a move.

## Requirements

### Requirement: A cards lane counts its cards at every limited depth

A cards lane with a WIP limit SHALL count the cards in its subtree. Moving a card within that subtree SHALL NOT add to the count.

#### Scenario: A split column is full

- **WHEN** a limited In Progress column holds its limit across Dev and Test
- **THEN** the column is at its limit
- **AND** moving a card between Dev and Test does not exceed it

#### Scenario: A card arrives from elsewhere

- **WHEN** a card moves into a limited lane from outside its subtree
- **THEN** the arriving card counts toward the limit

### Requirement: At-limit and over-limit are different readings

A cards column SHALL show a quiet at-limit state when the count equals the limit. It SHALL show an over-limit warning when the count is greater.

#### Scenario: The limit is reached

- **WHEN** a lane's card count equals its limit
- **THEN** it shows the at-limit reading without hazard tape

#### Scenario: The limit is exceeded

- **WHEN** a lane's card count is greater than its limit
- **THEN** it shows the over-limit treatment

### Requirement: The board's WIP policy is one rule for every move

A board SHALL apply one WIP policy to every path into a cards lane: visualize, justify or block.

#### Scenario: Visualize

- **WHEN** the policy is visualize and a move would exceed a limit
- **THEN** the card moves and the lane warns

#### Scenario: Justify

- **WHEN** the policy is justify and a move would exceed a limit
- **THEN** the move is held until a reason is given
- **AND** the reason is recorded on the card

#### Scenario: Block

- **WHEN** the policy is block and a move would exceed a limit
- **THEN** the move is refused and the card stays where it was

### Requirement: Initiative-section limits never enforce a move

An initiatives section's WIP limit SHALL be warning only. It SHALL NOT hold or refuse a card move that changes an initiative's derived section.

#### Scenario: A card pushes an initiative over its section limit

- **WHEN** a card move would take its parent initiative into a full section
- **THEN** the card still moves
- **AND** the section warns on the next render
