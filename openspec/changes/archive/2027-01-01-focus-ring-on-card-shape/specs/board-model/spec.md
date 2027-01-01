## ADDED Requirements

### Requirement: Card focus ring follows the card face and selection

An unselected wide initiative SHALL draw its keyboard focus ring on its rounded card face rather
than around the outer stack wrapper. A selected card SHALL keep its indigo selection frame as the
focus indicator without drawing a second focus ring when focus returns to it.

#### Scenario: Focus returns to a selected initiative

- **WHEN** a person opens the command palette while a wide initiative is selected and dismisses it
- **THEN** focus returns to the card
- **AND** only its rounded selection frame is drawn, with no square outer ring

#### Scenario: Keyboard focus on an unselected initiative

- **WHEN** a person focuses an unselected wide initiative with the keyboard
- **THEN** its focus ring follows the rounded card face
