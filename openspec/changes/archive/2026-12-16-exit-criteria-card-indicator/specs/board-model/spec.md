## ADDED Requirements

### Requirement: A card face shows its cell's exit criteria progress

A card whose cell lists exit criteria SHALL show its ticked and total counts on its face at every
detail level: a chip in the card foot at Full and Summary, a compact chip on the Compact row, and a
marker on the Mini tile with the counts in its accessible name and hover/focus layer. The chip
SHALL be amber while any criterion is unticked and emerald once all are ticked. The indicator SHALL
be absent when the cell lists none.

#### Scenario: An open criterion on a Full card

- **WHEN** a card in a cell with two exit criteria has one ticked at Full detail
- **THEN** its foot shows an amber **Exit criteria 1/2** chip
- **AND** the title says one criterion remains before the card can leave its cell

#### Scenario: All criteria ticked

- **WHEN** every criterion of the card's cell is ticked
- **THEN** the indicator is emerald and reads the full count
- **AND** its title says the card is ready to move on

#### Scenario: The indicator follows the detail level

- **WHEN** the board is drawn at Summary, Compact or Mini detail
- **THEN** Summary shows the chip in its footer band
- **AND** Compact shows its compact icon-and-count chip with the words in the accessible name
- **AND** Mini shows a marker with the counts in the tile's accessible name and hover layer

#### Scenario: A cell with no criteria

- **WHEN** a card sits in a cell that lists no exit criteria
- **THEN** no exit-criteria indicator is drawn at any detail level
