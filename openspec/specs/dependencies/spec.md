# dependencies Specification

## Purpose

Defines dependency links, their derived state, and how the Connections reading presents them.

## Requirements

### Requirement: A dependency runs across the decomposition

A dependency SHALL link two items where neither is the other's parent or descendant. A self-link and any link that would close a loop through existing dependencies SHALL be refused.

#### Scenario: A sibling dependency

- **WHEN** two cards below different initiatives are linked
- **THEN** the link is accepted
- **AND** it is stored in the direction waits-for

#### Scenario: A parent is offered as a dependency

- **WHEN** one item tries to depend on its own parent or descendant
- **THEN** the link is refused

### Requirement: Dependency state is derived

A dependency's state SHALL be derived from the two endpoints' statuses. No dependency SHALL store its own status.

#### Scenario: The blocker finishes

- **WHEN** a dependency's blocker reaches Done
- **THEN** the link reads as satisfied
- **AND** it stops counting as an open wait

#### Scenario: The dependent finishes

- **WHEN** the dependent reaches Done
- **THEN** the link reads as closed

### Requirement: External dependencies are boundary work, not placements

An item placed on another board SHALL appear in the dependencies-from-other-boards band as a reading. It SHALL NOT create a placement, WIP, card count or rollup on the reading board.

#### Scenario: A card waits on another board

- **WHEN** a card here depends on an item on another board
- **THEN** the external item appears in the boundary band
- **AND** the card here names it as an open wait

### Requirement: The Connections lens starts off

The Connections reading SHALL be off whenever a board is loaded. Turning it on SHALL be a reading for the current visit, not a saved preference.

#### Scenario: A board is reloaded

- **WHEN** a person reloads a board whose Connections lens was on
- **THEN** the board loads with the lens off

#### Scenario: The lens is turned on

- **WHEN** a person turns Connections on
- **THEN** the board draws its hierarchy and dependency strings
- **AND** the cards-flow work is otherwise unchanged

### Requirement: Empty dependency stages draw no placeholder copy

An external dependencies stage with nothing waiting in it SHALL stay visually empty below its
header, without a placeholder sentence.

#### Scenario: An empty external dependencies stage

- **WHEN** a dependency stage holds no matching external work
- **THEN** its column body draws no text
- **AND** the column and its header count remain visible
