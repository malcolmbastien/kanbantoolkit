## ADDED Requirements

### Requirement: Selecting an external dependency does not dim the board

Selecting an external dependency card SHALL highlight its dependent cards and draw their connector
strings without dimming unrelated cards. Clearing the selection SHALL clear the highlight and
strings. Dimming for an active card pick SHALL remain unchanged.

#### Scenario: Selecting a boundary card

- **WHEN** a person selects an external dependency card
- **THEN** its dependent cards are highlighted and the connector strings are drawn
- **AND** unrelated cards on the board are not dimmed

#### Scenario: Clearing a boundary selection

- **WHEN** the person clears the selection
- **THEN** the highlight and connector strings are removed
- **AND** no cards are left dimmed
