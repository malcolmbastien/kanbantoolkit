## ADDED Requirements

### Requirement: Discovery bulk selection offers only discovery actions

A bulk selection whose options all sit in a discovery flow SHALL move within the discovery flow, and
SHALL NOT offer **Roll up to** or moving the selection to another board. When every selected option
is in **Ready to commit**, the bulk bar SHALL offer **Send to Delivery**; when the selection mixes
stages or includes an option outside Ready to commit, that action SHALL NOT be offered.

#### Scenario: Moving discovery options in bulk

- **WHEN** a person selects discovery options and opens the bulk bar's lane list
- **THEN** it lists only discovery cells
- **AND** Roll up to and the board move control are not offered

#### Scenario: Sending several ready options

- **WHEN** every selected option is in Ready to commit
- **THEN** the bulk bar offers Send to Delivery
- **AND** choosing a delivery flow sends every selected option together
- **AND** the selection clears

#### Scenario: A selection that cannot all cross

- **WHEN** the selection includes an option in Ideas or Explore
- **THEN** the bulk bar does not offer Send to Delivery

#### Scenario: A refusal changes nothing

- **WHEN** any selected option cannot be committed to the chosen destination
- **THEN** no option in the selection is committed
