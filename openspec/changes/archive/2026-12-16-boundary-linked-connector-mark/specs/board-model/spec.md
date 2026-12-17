## ADDED Requirements

### Requirement: A selected external dependency card wears the connector mark

When an external dependency card is selected, its **linked** badge SHALL use the same connector
icon as an initiative card's connections badge rather than a separate link glyph. Deselecting SHALL
remove the badge; selection, connector strings and dependent highlighting SHALL stay unchanged.

#### Scenario: Selecting an external dependency card

- **WHEN** a person selects an external dependency card to show its connections
- **THEN** its **linked** badge shows the shared connector icon
- **AND** the badge shows no other glyph

#### Scenario: Clearing the selection

- **WHEN** the person clears that selection
- **THEN** the **linked** badge is gone and the connector string is cleared
