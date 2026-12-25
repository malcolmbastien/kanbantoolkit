## MODIFIED Requirements

### Requirement: An initiative drag's cursor reads the destination under the pointer

While an initiative is in the air, cards on the initiatives flow SHALL give up pointer events so
the cell beneath answers. A destination that accepts it SHALL show the grabbing cursor; one that
refuses it — another section, empty space, a column header, another card, or a cards workflow —
SHALL show the no-drop cursor and carry `data-drop-refusal`. A cards workflow SHALL show that
cursor everywhere inside it, cards included. A refused release SHALL leave the initiative in place.

#### Scenario: Hovering another card in a refusing section

- **WHEN** a person drags an initiative with work below over another initiative card in another section
- **THEN** that card gives way to its cell and the cell shows the no-drop cursor
- **AND** the flow carries `data-drop-refusal`
- **AND** releasing leaves the dragged initiative where it was

#### Scenario: Hovering a card in a section that accepts it

- **WHEN** a person drags an initiative within its own section over another card there
- **THEN** the cell shows the grabbing cursor
- **AND** the flow carries no drop refusal

#### Scenario: Hovering a cards workflow

- **WHEN** a person drags an initiative over a cards workflow, including over one of its cards
- **THEN** the cards workflow carries `data-drop-refusal` and the pointer shows the no-drop cursor
- **AND** releasing leaves the initiative in the initiatives flow
