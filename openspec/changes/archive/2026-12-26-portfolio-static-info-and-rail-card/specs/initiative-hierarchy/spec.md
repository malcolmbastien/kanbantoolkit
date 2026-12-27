## MODIFIED Requirements

### Requirement: Portfolio board uses a master-detail objective inspector

Below the period summary, the selected period's objectives SHALL form a master-detail inspector
with no Portfolio at a glance table. A left **Objectives** rail shows each objective at a uniform
compact height with title, health pill, segmented stage progress bar and
`percent% · done/total done` opposite a bordered **N Initiative(s)** pill, with no Mapped
initiatives line. The right renders one focused detail panel; rail items focus their objective.
Narrow windows stack rail above detail.

#### Scenario: Uniform objective rail

- **WHEN** a portfolio period contains several objectives
- **THEN** every rail item has the same compact height
- **AND** each shows its objective title, health pill, full-width segmented stage progress bar, and `percent% · done/total done` opposite a bordered initiative count pill
- **AND** no rail item draws a Mapped initiatives line

#### Scenario: No duplicate glance table

- **WHEN** a person opens a portfolio board
- **THEN** the board shows the period summary and master-detail inspector
- **AND** no separate Portfolio at a glance table or coverage grid is drawn

#### Scenario: Selecting an objective focuses its detail

- **WHEN** a person selects a different objective in the rail
- **THEN** the right detail panel shows only that objective's warning when present, key results and mapped initiatives
- **AND** the selected rail item is marked pressed

### Requirement: Objective rail shows the derived reading and focused detail keeps warnings

The Objectives rail SHALL carry each objective's health pill, segmented progress bar,
`percent% · done/total done` and initiative count. The focused objective detail SHALL lead with
static information (description and inline Key Results), then the rolled-up warning callout when
at Risk or Watch, then mapped initiatives. It SHALL NOT repeat Health or Progress tiles.

#### Scenario: Card reading matches the rail

- **WHEN** a person selects an objective on a portfolio board
- **THEN** its rail item shows its health level, segmented progress bar and `percent% · done/total done`
- **AND** the focused detail draws no Health or Progress tiles

#### Scenario: Static information leads the focused detail

- **WHEN** a person reads a focused objective detail with description and key results
- **THEN** the description and inline Key Results appear above the warning callout and mapped initiatives
- **AND** the mapped initiatives section follows them

#### Scenario: At-risk work is explained on the card

- **WHEN** an objective’s serving initiative raises a risk rule such as a blocked card below it
- **THEN** its focused detail shows the rolled-up warning callout naming the initiative and that rule
- **AND** the same reason is behind the rail item's At risk reading

#### Scenario: An objective with no mapping

- **WHEN** no initiative is mapped to an objective
- **THEN** its rail item shows **No coverage** and **No mapped work**
- **AND** its focused detail draws no Health or Progress tiles, warning callout or progress bar
- **AND** it says that no initiative is mapped to it

#### Scenario: An objective card is a mini dashboard

- **WHEN** a person reads a selected objective's detail panel on a wide portfolio board
- **THEN** the warning callout is compact rather than spanning the panel
- **AND** no Health or Progress tiles are repeated from the rail
- **AND** the static information leads, then the warning callout, then the mapped initiative rows and mapping picker
