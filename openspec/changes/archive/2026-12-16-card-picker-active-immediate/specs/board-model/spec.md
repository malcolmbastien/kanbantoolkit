## ADDED Requirements

### Requirement: The card picker opens on # and offers active cards only

Typing `#` in a description SHALL open the searchable card picker immediately, even before a query.
The picker SHALL offer active cards other than the card being edited and SHALL NOT suggest archived
cards; typing filters by title. Escape SHALL close the picker without changing the text or closing
the drawer, and `# ` at the start of a line SHALL still start a heading. A reference to a card later
archived SHALL remain readable.

#### Scenario: Picker opens and filters

- **WHEN** a person types `#` in a description
- **THEN** the picker is shown at once with active cards
- **AND** typing narrows it by title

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
