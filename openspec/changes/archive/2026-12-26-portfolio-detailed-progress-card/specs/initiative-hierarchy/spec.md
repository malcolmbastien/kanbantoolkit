## RENAMED Requirements

- FROM: `### Requirement: Objective rail shows the derived reading and focused detail leads with static information`
- TO: `### Requirement: Objective rail shows the derived reading and focused detail shows detailed progress`

## MODIFIED Requirements

### Requirement: Portfolio board uses a master-detail objective inspector

Below the period summary, the selected period's objectives SHALL form a master-detail inspector
with no Portfolio at a glance table. A left **Objectives** rail shows each objective uniformly
with title, health pill, a high-level single-fill progress bar, `percent% · done/total done` and
an initiative-count pill, without a stage breakdown or Mapped initiatives line. The right renders
one focused detail panel focused by rail selection. Narrow windows stack rail above detail.

#### Scenario: Uniform objective rail

- **WHEN** a portfolio period contains several objectives
- **THEN** every rail item has the same compact height
- **AND** each shows its objective title, health pill, single-fill progress bar and `percent% · done/total done` opposite a bordered initiative count pill
- **AND** the rail card draws no stage-segmented bar and no Mapped initiatives line

#### Scenario: No duplicate glance table

- **WHEN** a person opens a portfolio board
- **THEN** the board shows the period summary and master-detail inspector
- **AND** no separate Portfolio at a glance table or coverage grid is drawn

#### Scenario: Selecting an objective focuses its detail

- **WHEN** a person selects a different objective in the rail
- **THEN** the right detail panel shows only that objective's key results, detailed progress and mapped initiatives
- **AND** the selected rail item is marked pressed

### Requirement: Objective rail shows the derived reading and focused detail shows detailed progress

Objective rail entries SHALL show title, health pill, a high-level single-fill progress bar,
`percent% · done/total done` and an initiative count. The focused detail SHALL lead with static
description and inline Key Results, then a detailed **Progress** card (large percent, `done of
total done`, full-width segmented stage bar), then mapped initiatives; it SHALL draw no Health
tile or warning callout.

#### Scenario: Card reading matches the rail

- **WHEN** a person selects an objective on a portfolio board
- **THEN** its rail item shows its health level, single-fill progress bar and `percent% · done/total done`
- **AND** the focused detail draws the detailed Progress card and no Health tile or warning callout

#### Scenario: Progress card shows the stage breakdown

- **WHEN** a person reads the focused Progress card
- **THEN** it shows a Progress label, the large percentage, `done of total done`, and a full-width segmented bar for done, in progress, not started and backlog
- **AND** the rail entry's summary bar is a single fill with no stage segments

#### Scenario: Static information leads the focused detail

- **WHEN** a person reads a focused objective detail with description and key results
- **THEN** the description and inline Key Results appear above the Progress card and mapped initiatives
- **AND** the mapped initiatives section follows the Progress card

#### Scenario: At-risk work is explained on the card

- **WHEN** an objective’s serving initiative raises a risk rule such as a blocked card below it
- **THEN** its rail item shows **At risk** and the mapped initiative row shows its warning count
- **AND** expanding that row names the specific issue and warning rule behind it

#### Scenario: An objective with no mapping

- **WHEN** no initiative is mapped to an objective
- **THEN** its rail item shows **No coverage** and **No mapped work**
- **AND** its focused detail draws no Progress card, Health tile, warning callout or progress bar
- **AND** it says that no initiative is mapped to it

#### Scenario: An objective card is a mini dashboard

- **WHEN** a person reads a selected objective's detail panel on a wide portfolio board
- **THEN** the static information leads, then the Progress card, then the mapped initiative rows and mapping picker
- **AND** no Health tile or warning callout is drawn
