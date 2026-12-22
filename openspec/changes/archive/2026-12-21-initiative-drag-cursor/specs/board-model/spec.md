## ADDED Requirements

### Requirement: An initiative drag's cursor reads the destination under the pointer

While an initiative is in the air, every card on the initiatives flow SHALL give up pointer events
so the cell beneath it answers the pointer, hover and cursor. A destination that accepts the
initiative SHALL show the grabbing cursor; a destination that refuses it SHALL show the no-drop
cursor and carry `data-drop-refusal`, whether the pointer is over empty space, a column header or
another card in that section. Releasing a refused drop SHALL still leave the initiative in place.

#### Scenario: Hovering another card in a refusing section

- **WHEN** a person drags an initiative with work below over another initiative card in another section
- **THEN** that card gives way to its cell and the cell shows the no-drop cursor
- **AND** the flow carries `data-drop-refusal`
- **AND** releasing leaves the dragged initiative where it was

#### Scenario: Hovering a card in a section that accepts it

- **WHEN** a person drags an initiative within its own section over another card there
- **THEN** the cell shows the grabbing cursor
- **AND** the flow carries no drop refusal
