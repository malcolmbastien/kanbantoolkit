## RENAMED Requirements

- FROM: `### Requirement: Portfolio periods are managed directly from the read summary`
- TO: `### Requirement: Portfolio periods are managed in the Periods window`

## MODIFIED Requirements

### Requirement: Edit objectives is a Save or Cancel draft

Choosing **Edit objectives** SHALL open a non-persisted draft of objectives and key results. The
secondary bar SHALL show the same **Save**/**Cancel** pair as Edit layout, Save disabled until
changed; Save commits, Cancel discards, and board switches are refused while drafting. Only the
editing period header SHALL show, editing fields SHALL stay compact, and the editing toolbar SHALL
use the period picker without offering period creation, editing or deletion.

#### Scenario: Entering and leaving the objective editor

- **WHEN** a person opens **Edit objectives**
- **THEN** Save is disabled until a change is made and Cancel is offered
- **AND** the read-mode period summary is not drawn beside the editing period header
- **AND** the editing title, description and key result fields stay compact rather than spanning the window

#### Scenario: Saving and cancelling the draft

- **WHEN** a person edits objectives or key results and clicks **Save**
- **THEN** the changes commit and the draft closes
- **WHEN** they instead click **Cancel**
- **THEN** the changes are discarded and the previous reading returns
- **AND** switching boards while the draft is open is refused

#### Scenario: Editing a period while reading

- **WHEN** a writer manages a period from the Periods window while the portfolio board is reading
- **THEN** the period’s name and window can be saved or its empty row removed without entering Edit objectives
- **AND** **Cancel** leaves the period unchanged
- **AND** the editing toolbar does not offer period management controls

### Requirement: Portfolio periods are managed in the Periods window

A writer SHALL manage periods in a separate **Periods** dialog opened from the secondary bar beside
**Edit objectives**, without entering Edit objectives. The dialog SHALL list periods by name, phase, window and
committed objective count, offering **New period**, inline
**Edit period**, and **Delete period** visible on every row. **Delete period** SHALL be disabled
with a reason while objectives are committed. The period toolbar SHALL show no objective cap or
over-limit warning.

#### Scenario: Creating and choosing periods while reading

- **WHEN** a writer opens **Periods**, clicks **New period**, names it and sets its window
- **THEN** the period is created without entering Edit objectives
- **AND** the read summary’s period picker switches between periods on the board

#### Scenario: Editing and deleting empty periods while reading

- **WHEN** a writer clicks **Edit period** or **Delete period** for an empty period in the Periods window
- **THEN** its name and window can be saved or the period removed without opening Edit objectives
- **AND** **Cancel** leaves an edit unchanged

#### Scenario: Delete period stays visible with a reason

- **WHEN** a period has committed objectives
- **THEN** its **Delete period** action stays visible and disabled
- **AND** the row says how many objectives are committed so the writer knows why

#### Scenario: No objective commitment limit

- **WHEN** a person opens Edit objectives or puts many objectives in one period
- **THEN** no objective cap counter or over-limit warning is shown

## ADDED Requirements

### Requirement: Portfolio period picker shows names above dates

The read-mode period summary and the Edit objectives toolbar SHALL use a wide period picker whose
trigger and options show the period name on its own line above its dates, unobstructed. The
read-mode summary’s picker SHALL switch which period the summary displays, and the toolbar SHALL
have no period creation, edit or delete controls.

#### Scenario: Picker names and dates are unobstructed

- **WHEN** a person opens the period picker on the read-mode portfolio summary
- **THEN** the trigger shows the selected period’s name on one line and its dates on another
- **AND** every option shows its name above its dates without clipping
- **AND** choosing an option switches the displayed period

#### Scenario: Editing objectives keeps only the picker

- **WHEN** a writer opens Edit objectives
- **THEN** the period picker is available to choose the period for a new objective
- **AND** New period, Edit period and Delete period are not on the toolbar or board
