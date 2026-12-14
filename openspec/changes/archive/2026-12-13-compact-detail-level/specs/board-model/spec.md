## ADDED Requirements

### Requirement: A board has a level of detail

A board SHALL offer a Detail dial with four levels, from least to most detailed: **Mini**, **Compact**,
**Summary** and **Full**. The level SHALL be a reading choice kept per board for the person choosing
it: it SHALL NOT change a placement, a rollup, a limit or a warning. A board nobody has chosen for
SHALL open at Full. Design mode SHALL draw Full and disable the dial, and the chosen level SHALL
return when design mode ends.

#### Scenario: A level is chosen

- **WHEN** a person chooses Compact on a board
- **THEN** that board's cards are drawn at Compact detail
- **AND** another board keeps its own level

#### Scenario: Design mode

- **WHEN** a person enters design mode on a board at Compact detail
- **THEN** its cards are drawn at Full detail and the dial is disabled
- **AND** when design mode ends the board is at Compact detail again

### Requirement: A Compact card is one line

A card at Compact detail SHALL be drawn as one line in its cell's list: the type's colour, the
title on a single line, a marker when it is blocked or carries a warning, its due day when it has
one, and its first assignee. It SHALL keep every reason, every assignee and the parent it rolls up to
in its hover reading and its accessible name, and it SHALL open and lift like a card at any other
level. It SHALL NOT draw a footer band, a progress bar or a list of criteria or checklist lines.

#### Scenario: A long title

- **WHEN** a card's title is longer than the line
- **THEN** the title is cut at the end of the line
- **AND** the whole title is in the card's accessible name and its hover reading

#### Scenario: Dropping a card

- **WHEN** a person drags a card over a cell at Compact detail
- **THEN** the cell shows the place the card would land between its cards, as at Summary detail

### Requirement: Compact initiatives cells give back their floor

At Compact detail an empty cell of the initiatives flow SHALL NOT keep the floor height it keeps at
the other levels, and SHALL still be a place an initiative can be dropped.

#### Scenario: An empty cell

- **WHEN** a program board at Compact detail has a cell with no initiative
- **THEN** the cell is shorter than the same cell at Summary detail
- **AND** an initiative dropped on it lands in it
