## REMOVED Requirements

### Requirement: Objective rail shows the derived reading and focused detail shows detailed progress

**Reason**: The focused detail's detailed Progress card was removed; the objective's segmented
progress summary lives on the Objectives rail card and the focused detail goes straight from
static information to mapped initiatives.

**Migration**: See **Objective rail shows the derived reading and focused detail leads with static information**.

## MODIFIED Requirements

### Requirement: Portfolio board uses a master-detail objective inspector

Below the period summary, the selected period's objectives SHALL form a master-detail inspector
with no Portfolio at a glance table. A left **Objectives** rail shows each objective uniformly
with title, health pill, a full-width segmented stage bar, `percent% · done/total done` and a
bordered initiative-count pill, without a Mapped initiatives line. The right renders one focused
detail panel focused by rail selection. Narrow windows stack rail above detail.

#### Scenario: Uniform objective rail

- **WHEN** a portfolio period contains several objectives
- **THEN** every rail item has the same compact height
- **AND** each shows its objective title, health pill, full-width segmented stage progress bar and `percent% · done/total done` opposite a bordered initiative count pill
- **AND** no rail item draws a Mapped initiatives line

#### Scenario: No duplicate glance table

- **WHEN** a person opens a portfolio board
- **THEN** the board shows the period summary and master-detail inspector
- **AND** no separate Portfolio at a glance table or coverage grid is drawn

#### Scenario: Selecting an objective focuses its detail

- **WHEN** a person selects a different objective in the rail
- **THEN** the right detail panel shows only that objective's key results and mapped initiatives
- **AND** the selected rail item is marked pressed

## ADDED Requirements

### Requirement: Objective rail shows the derived reading and focused detail leads with static information

The Objectives rail SHALL carry each objective's health pill, segmented stage progress bar
(`done/in-progress/not-started/backlog`), `percent% · done/total done` and initiative count. The
focused objective detail SHALL lead with static information (description and inline Key Results),
then mapped initiatives; it SHALL NOT repeat Health or Progress cards or draw a warning callout.

#### Scenario: Card reading matches the rail

- **WHEN** a person selects an objective on a portfolio board
- **THEN** its rail item shows its health level, segmented progress bar and `percent% · done/total done`
- **AND** the focused detail draws no Health tile, detailed Progress card or warning callout

#### Scenario: Static information leads the focused detail

- **WHEN** a person reads a focused objective detail with description and key results
- **THEN** the description and inline Key Results appear above the mapped initiatives
- **AND** no Health tile, Progress card or warning callout sits between them and the mapped initiatives

#### Scenario: At-risk work is explained on the card

- **WHEN** an objective’s serving initiative raises a risk rule such as a blocked card below it
- **THEN** its rail item shows **At risk** and the mapped initiative row shows its warning count
- **AND** expanding that row names the specific issue and warning rule behind it

#### Scenario: An objective with no mapping

- **WHEN** no initiative is mapped to an objective
- **THEN** its rail item shows **No coverage** and **No mapped work**
- **AND** its focused detail draws no Health tile, Progress card, warning callout or progress bar
- **AND** it says that no initiative is mapped to it

#### Scenario: An objective card is a mini dashboard

- **WHEN** a person reads a selected objective's detail panel on a wide portfolio board
- **THEN** the static information leads, then the mapped initiative rows and mapping picker
- **AND** no Health tile, detailed Progress card or warning callout is drawn
