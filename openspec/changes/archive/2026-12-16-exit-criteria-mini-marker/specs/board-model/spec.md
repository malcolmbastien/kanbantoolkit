## MODIFIED Requirements

### Requirement: A card face shows its cell's exit criteria progress

A card whose cell lists exit criteria SHALL show them at each detail level: at Full a tickable
checklist below the footer, at Summary and Compact a chip with counts, and at Mini no marker while
the tile's accessible name and hover layer carry the counts. Pressing a checklist row SHALL toggle
its criterion without opening or dragging it, and rows SHALL be disabled when read-only. The
reading SHALL be amber while any is unticked and emerald once all are ticked. No criteria SHALL
draw no indicator.

#### Scenario: An open criterion on a Full card

- **WHEN** a Full card in a cell with two exit criteria has one ticked
- **THEN** the checklist sits below the card footer, lists both criteria and reads 1/2 in amber
- **AND** pressing the unticked row ticks it without opening or dragging the card
- **AND** the row is disabled when the card is locked or read-only

#### Scenario: All criteria ticked

- **WHEN** every criterion of the card's cell is ticked
- **THEN** the indicator is emerald and reads the full count
- **AND** its title says the card is ready to move on

#### Scenario: The indicator follows the detail level

- **WHEN** the board is drawn at Summary, Compact or Mini detail
- **THEN** Summary shows the chip in its footer band
- **AND** Compact shows its compact icon-and-count chip with the words in the accessible name
- **AND** Mini shows no marker, while its accessible name and hover layer carry the counts

#### Scenario: A cell with no criteria

- **WHEN** a card sits in a cell that lists no exit criteria
- **THEN** no exit-criteria indicator is drawn at any detail level
