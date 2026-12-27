## MODIFIED Requirements

### Requirement: Portfolio period picker shows names above dates

The period summary SHALL use a wide period picker whose trigger and options show the period name
above its dates, unobstructed. Its focus label slot SHALL keep a fixed width so the picker stays in
place when the selected period changes. The picker SHALL switch the displayed period while reading
and while **Edit objectives** is open; the Add objective bar SHALL NOT duplicate it or offer
period controls.

#### Scenario: Picker names and dates are unobstructed

- **WHEN** a person opens the period picker on the read-mode portfolio summary
- **THEN** the trigger shows the selected period’s name on one line and its dates on another
- **AND** every option shows its name above its dates without clipping
- **AND** choosing an option switches the displayed period

#### Scenario: Period picker keeps its position

- **WHEN** a person picks another period in the summary's period picker
- **THEN** the picker keeps the same horizontal position even though the focus label text changes
- **AND** the focus label remains in its fixed-width slot

#### Scenario: Editing objectives keeps only the picker

- **WHEN** a writer opens Edit objectives
- **THEN** the period summary's period picker remains visible and switches the objective set being edited
- **AND** a new objective joins the selected period without a second period picker in the Add objective bar
- **AND** New period, Edit period and Delete period are not on the board or Add objective bar
