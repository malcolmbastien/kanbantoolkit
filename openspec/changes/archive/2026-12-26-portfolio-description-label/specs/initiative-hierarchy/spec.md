## MODIFIED Requirements

### Requirement: Objective rail shows the derived reading and focused detail leads with static information

The Objectives rail SHALL carry each objective's health pill, segmented stage progress bar
(`done/in-progress/not-started/backlog`), `percent% · done/total done` and initiative count. The
focused objective detail SHALL lead with static information — a **Description** heading above the
paragraph when a description exists, then inline **Key results** — then mapped initiatives; it
SHALL NOT repeat Health or Progress cards or draw a warning callout.

#### Scenario: Card reading matches the rail

- **WHEN** a person selects an objective on a portfolio board
- **THEN** its rail item shows its health level, segmented progress bar and `percent% · done/total done`
- **AND** the focused detail draws no Health tile, detailed Progress card or warning callout

#### Scenario: Static information leads the focused detail

- **WHEN** a person reads a focused objective detail with description and key results
- **THEN** a **Description** heading appears above the description paragraph
- **AND** the **Key results** label and inline statements follow, above the mapped initiatives
- **AND** no Health tile, Progress card or warning callout sits between them and the mapped initiatives

#### Scenario: An objective without a description

- **WHEN** an objective has no description
- **THEN** no Description heading is drawn in its focused detail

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
