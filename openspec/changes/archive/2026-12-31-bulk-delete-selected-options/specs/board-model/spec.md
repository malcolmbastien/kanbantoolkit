## MODIFIED Requirements

### Requirement: The bulk bar groups its actions

The multi-select bar SHALL present its selection count and **Clear selection** in a header row and
group its actions into labelled **Move**, **Triage**, **Organize** and **File** sections. The
handheld selection sheet SHALL use the same groups, and triage menus SHALL render above the fixed
bar without clipping while keeping Escape and outside-press dismissal. The **File** group SHALL
include **Delete** for every selection, confirmed permanently.

#### Scenario: Reading the bulk bar at a glance

- **WHEN** a person selects several cards on a wide screen
- **THEN** Move, Triage, Organize and File are separate labelled groups
- **AND** selection count and Clear selection sit above them
- **AND** File offers Delete

#### Scenario: Using a triage menu

- **WHEN** a person opens a Triage menu near the bottom of the screen
- **THEN** the menu appears above the bar, whole and clickable

#### Scenario: The handheld sheet

- **WHEN** the actions sheet opens on a handheld screen
- **THEN** the same four groups organise its controls
