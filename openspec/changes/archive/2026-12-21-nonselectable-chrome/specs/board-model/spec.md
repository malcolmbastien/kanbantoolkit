## ADDED Requirements

### Requirement: Chips and controls stay out of text selection

Buttons, warning chips, priority marks, tag pills, due chips and other action chrome SHALL NOT
select their text when pressed or dragged over, so expanding a warning or pressing a mark never
leaves a highlighted label. Form fields, editable text, card descriptions and drawer prose that
carries copyable words SHALL remain selectable.

#### Scenario: Expanding a warning

- **WHEN** a person presses a warning chip in the drawer
- **THEN** the chip's label is not added to the document selection
- **AND** its expanded reason and cards remain readable

#### Scenario: Pressing a card mark

- **WHEN** a person presses a card's priority mark, tag pill or due chip
- **THEN** their text is not selectable

#### Scenario: Copying a field or description

- **WHEN** a person selects text in a drawer field or description
- **THEN** the words remain selectable and copyable
