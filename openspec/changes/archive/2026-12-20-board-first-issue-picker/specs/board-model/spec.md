## MODIFIED Requirements

### Requirement: The card picker opens on # and offers active cards only

Typing `#` in a description SHALL open the card picker immediately, even before a query. With an
empty query it SHALL offer only active cards placed on the board in view, other than the card being
edited; once a non-whitespace query is typed it SHALL search every active matching card in the
workspace by title, never archived cards. Escape SHALL close the picker without changing the text or
drawer, `# ` still starts a heading, and a later-archived reference stays readable.

#### Scenario: Picker opens and filters

- **WHEN** a person types `#` in a description on a board
- **THEN** the picker opens at once with active cards placed on that board
- **AND** archived cards, cards on other boards and the card being edited are not shown
- **AND** typing text searches every matching active card across the workspace, while archived cards stay out

#### Scenario: Archived card is not offered

- **WHEN** a person searches the card picker for an archived card
- **THEN** that card is not an option

#### Scenario: Escape leaves the typed text

- **WHEN** a person presses Escape with the picker open
- **THEN** only the picker closes
- **AND** the text already typed stays in the description

#### Scenario: Existing reference to an archived card

- **WHEN** a referenced card is archived after the reference was written
- **THEN** the description chip remains readable

## ADDED Requirements

### Requirement: A comment offers # issue references with the board-first picker

Typing `#` in a comment SHALL open the same issue picker, offering active cards on the board in view
until a query is typed and workspace-wide matches after that. Choosing a card SHALL keep its readable
title in the composer and post a linked card reference; the comment SHALL draw a card chip, and
clicking that chip SHALL open the referenced card on its own board.

#### Scenario: Referencing an issue in a comment

- **WHEN** a person types `#` in a comment
- **THEN** the picker lists active cards on the board in view, excluding the current card and archived cards

#### Scenario: Searching beyond the board in a comment

- **WHEN** the person types a query matching work on another board
- **THEN** that workspace card is offered and choosing it inserts its title in the comment composer

#### Scenario: Opening a referenced issue from a comment

- **WHEN** the person sends the comment and clicks the card chip it draws
- **THEN** the referenced card opens, including when it lives on another board
