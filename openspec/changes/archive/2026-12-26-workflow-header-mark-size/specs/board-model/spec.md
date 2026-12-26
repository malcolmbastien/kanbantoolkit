## ADDED Requirements

### Requirement: A workflow header mark is sized to lead its title

Every workflow header SHALL draw its mark in a 20px slot. A board flow's glyph SHALL draw at 16px with a 2.35 stroke, and the boundary workflow's chain-link glyph at 15px with the same stroke. The mark SHALL keep its colour and alignment with the title and fold control, and SHALL NOT change header height, counts or behaviour.

#### Scenario: A board flow header

- **WHEN** a board renders its flow headers
- **THEN** each mark's slot is 20px and its glyph is 16px with a 2.35 stroke
- **AND** the boundary mark's glyph is 15px with a 2.35 stroke in the same 20px slot
- **AND** the header keeps its height and alignment

#### Scenario: A workflow mark at another size

- **WHEN** a workflow mark is drawn outside a board header, such as in the link picker
- **THEN** its glyph keeps the same colour and heavier stroke
