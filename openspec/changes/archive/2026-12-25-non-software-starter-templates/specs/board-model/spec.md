## ADDED Requirements

### Requirement: Built-in starter templates cover work beyond software

The app SHALL ship **Marketing**, **Sales Pipeline**, **Hiring** and **Onboarding** team templates
alongside the software designs. Each SHALL have one cards flow named for its work, the four typed
top-level columns, and cells and lane notes for its own stages. Existing workspaces SHALL gain
missing built-ins through migration without duplicating them.

#### Scenario: The Templates tab

- **WHEN** a person opens the Templates tab
- **THEN** Marketing, Sales Pipeline, Hiring and Onboarding are offered with the other built-ins

#### Scenario: Using one

- **WHEN** a person makes a board from the Marketing template
- **THEN** the board has a Campaigns flow with its typed columns and the Marketing cells

#### Scenario: An existing workspace

- **WHEN** old state that predates these templates is loaded
- **THEN** the four templates are added once and later loads do not duplicate them
