## MODIFIED Requirements

### Requirement: Portfolio period picker shows names above dates

The period summary SHALL use a wide period picker whose trigger and options show the period name
above its dates, unobstructed. The focus label SHALL sit directly above the picker on the same
left edge, with no fixed-width gap beside it, and the picker SHALL keep its horizontal position
when the selected period changes. The picker SHALL switch the displayed period while reading and
while **Edit objectives** is open; the Add objective bar SHALL NOT duplicate it or offer period
controls.

#### Scenario: Picker names and dates are unobstructed

- **WHEN** a person opens the period picker on the read-mode portfolio summary
- **THEN** the trigger shows the selected period’s name on one line and its dates on another
- **AND** every option shows its name above its dates without clipping
- **AND** choosing an option switches the displayed period

#### Scenario: Period picker keeps its position

- **WHEN** a person picks another period in the summary's period picker
- **THEN** the focus label stays directly above the picker at the same left edge
- **AND** the picker keeps the same horizontal position even though the focus label text changes

#### Scenario: Editing objectives keeps only the picker

- **WHEN** a writer opens Edit objectives
- **THEN** the period summary's period picker remains visible and switches the objective set being edited
- **AND** a new objective joins the selected period without a second period picker in the Add objective bar
- **AND** New period, Edit period and Delete period are not on the board or Add objective bar

## ADDED Requirements

### Requirement: Portfolio board typography uses weight and size hierarchy

Portfolio board text SHALL be heavy and stepped by size: the focused objective title at heading
size, rail titles at title size, mapped-initiative titles at body size, with medium-weight body
prose and bold meta labels and chips. The period summary's time reading and health counts SHALL be
bold.

#### Scenario: Reading the portfolio board hierarchy

- **WHEN** a person opens a portfolio board with an objective and mapped initiatives
- **THEN** the focused objective title is 18px bold, the rail title 15px bold, and the mapped-initiative title 13px bold
- **AND** body prose is 13px medium while meta labels stay bold
