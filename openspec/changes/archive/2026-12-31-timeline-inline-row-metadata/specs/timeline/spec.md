## ADDED Requirements

### Requirement: Timeline label metadata sits inline on the title line

Every Timeline label row SHALL show its metadata inline on the title line with the inline date
fields beneath and no separate metadata row. A dated label row SHALL be 76px high. The stage dot
carries status through its tooltip and accessible name; type/category is a compact coloured mark
with accessible text; board, owner and swimlane counts sit inline, with the undated jump control.

#### Scenario: Reading metadata on a label row

- **WHEN** a person reads a Timeline label row
- **THEN** its title and metadata share the first line and its date fields sit beneath
- **AND** no separate metadata line is drawn below the dates
- **AND** the row is 76px high

#### Scenario: The warning and type remain available

- **WHEN** a row has a card type or initiative category, an off-board placement or a due date before its target
- **THEN** the type/category mark and accessible label, board name and amber warning mark appear on the title line
- **AND** the warning mark's tooltip and accessible text say due before target

## MODIFIED Requirements

### Requirement: A due date before the target is called out

When an item has a due date and a target date, and the due date falls before the target end — or
before the only target date when there is no end — the timeline SHALL give its bar and due marker
the warning treatment and show an amber **due before target** mark on its frozen row, named in its
tooltip and accessible text. A due date on or after the target end, or with no target date, keeps
ordinary treatment and changes no date, target window, status, rollup or section.

#### Scenario: The promise is before the planned finish

- **WHEN** a card is due on 5 November and its target window ends on 10 November
- **THEN** its bar carries the warning accent
- **AND** its due marker carries the warning treatment
- **AND** its frozen row shows the amber warning mark with **due before target** in its tooltip and accessible text

#### Scenario: The promise is on or after the planned finish

- **WHEN** a card is due on 10 November and its target window ends on 10 November
- **THEN** its bar keeps its ordinary treatment
- **AND** its due marker keeps the ordinary treatment
- **AND** the row shows no due-before-target warning mark

#### Scenario: There is no target date

- **WHEN** a card has a due date and no target date
- **THEN** its bar keeps its ordinary treatment
- **AND** its due marker keeps the ordinary treatment
- **AND** no **due before target** reading is invented
