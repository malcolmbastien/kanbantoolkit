# board-model Specification

## ADDED Requirements

### Requirement: A team board's initiatives workflow wears a slightly darker header

On a Team board, its own initiatives workflow header SHALL wear a slightly darker neutral shelf
than its cards workflow headers, in both themes, so the strategic workflow reads apart at a
glance. It SHALL keep its mark, name, edit controls, sticky shelf and count, and SHALL change no
placement, count, filter, rollup or metric.

#### Scenario: Initiatives header reads apart from cards

- **WHEN** a team board renders its initiatives workflow and a cards workflow
- **THEN** the initiatives header's background is darker than the cards header's background
- **AND** the cards headers keep the neutral shelf

#### Scenario: Dark theme keeps the separation

- **WHEN** the dark theme is drawn
- **THEN** the initiatives header still reads darker than the cards workflow header
- **AND** its heading and controls remain readable
