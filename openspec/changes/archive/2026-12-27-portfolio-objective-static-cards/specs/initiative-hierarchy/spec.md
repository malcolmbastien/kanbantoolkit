## MODIFIED Requirements

### Requirement: Objective rail shows the derived reading and focused detail leads with static information

The Objectives rail SHALL carry each objective's health pill, segmented stage progress bar
(`done/in-progress/not-started/backlog`), `percent% · done/total done` and initiative count. The
focused detail SHALL lead with static information as cards — Description with Show more for long
text, Key results with count, period targets and statement tiles — then mapped initiatives; it
SHALL NOT repeat Health or Progress cards or draw a warning callout.

#### Scenario: Card reading matches the rail

- **WHEN** a person selects an objective on a portfolio board
- **THEN** its rail item shows its health level, segmented progress bar and `percent% · done/total done`
- **AND** the focused detail draws no Health tile, detailed Progress card or warning callout

#### Scenario: Static information leads the focused detail

- **WHEN** a person reads a focused objective detail with description and key results
- **THEN** the Description and Key results cards sit side by side with equal height
- **AND** the Description card shows a Show more toggle when long and toggles to Show less
- **AND** Key results shows its count, the period target label such as `Q4 targets`, and statement tiles with trailing `%` or `pp` targets as badges

#### Scenario: An objective without a description

- **WHEN** an objective has key results but no description
- **THEN** the Key results card spans the full static width with statements tiled horizontally
- **AND** no Description card is drawn

#### Scenario: Only description exists

- **WHEN** an objective has a description but no key results
- **THEN** the Description card spans the full static width and no Key results card is drawn

#### Scenario: Neither description nor key results exists

- **WHEN** an objective has neither description nor key results
- **THEN** no static cards or empty placeholder are drawn
- **AND** mapped initiatives still follow directly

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
- **THEN** the static cards lead, then the mapped initiative rows and mapping picker
- **AND** no Health tile, detailed Progress card or warning callout is drawn
