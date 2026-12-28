## MODIFIED Requirements

### Requirement: Timeline colour lenses paint bars and carry a legend

The timeline SHALL offer colour lenses for stage (default), health, owner and board. A lens SHALL paint bars and milestone marks consistently and show a legend naming its values; it is a reading only, never changing derived status, and lives in the address (`tlcolor`) and saved views. The stage lens SHALL use board root column header tints and dark ink, and frozen-column stage dots SHALL share the Stage legend swatch's fill and border.

#### Scenario: Reading the health lens

- **WHEN** a person chooses Health in Colour by
- **THEN** bars with at-risk, watch or clear health paint in those tones
- **AND** the legend names those tones and the link carries `tlcolor=health`

#### Scenario: Owner lens on a plan with unassigned work

- **WHEN** a person chooses Owner in Colour by
- **THEN** each primary owner gets a stable palette colour and unassigned work reads Unassigned in the legend

#### Scenario: Stage lens matches the board columns

- **WHEN** a person reads a stage-coloured Timeline bar or legend swatch
- **THEN** Backlog, Not Started, In Progress and Done use the same tint behind dark ink as the board columns
- **AND** the colours follow the active light or dark theme

#### Scenario: Initiative dots match the Stage legend

- **WHEN** a person compares a frozen-column initiative dot with the Stage legend swatch for its stage
- **THEN** both use the same fill and border colour
