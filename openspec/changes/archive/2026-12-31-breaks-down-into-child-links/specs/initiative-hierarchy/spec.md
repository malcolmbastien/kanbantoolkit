## ADDED Requirements

### Requirement: Breaks down into child rows link to their items

Every **Breaks down into** child row SHALL be a link to that child. Activating the row or its
title SHALL open the child: in place when it lives on the current board, and on its own board with
its drawer open when it lives elsewhere. A child on another board SHALL show that board as an away
chip with a right arrow.

#### Scenario: Opening a child on the same board

- **WHEN** a person activates a **Breaks down into** child that lives on the board in front of them
- **THEN** that child opens in the drawer in place

#### Scenario: Following a child to another board

- **WHEN** a person activates a **Breaks down into** child that lives on another board
- **THEN** the child's own board opens with that child's drawer open there
- **AND** the row shows that board as an indigo chip with a right arrow
