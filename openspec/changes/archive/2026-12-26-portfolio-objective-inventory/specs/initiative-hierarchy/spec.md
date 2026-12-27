## MODIFIED Requirements

### Requirement: Edit objectives is a Save or Cancel draft

Choosing **Edit objectives** SHALL open a non-persisted objective draft in a full-screen modal
inventory over the board, with Save and Cancel in its top bar (Save disabled until changed). Save
commits and closes; Cancel or Escape closes and discards. Board switches while drafting
are refused, the board behind stays on saved data, and the toolbar has no period management.

#### Scenario: Entering and leaving the objective editor

- **WHEN** a person opens **Edit objectives**
- **THEN** a full-screen dialog appears with Save disabled until a change and Cancel offered
- **AND** the reading board is stripped away behind it on its saved state
- **AND** the editing title, description and key result fields stay compact rather than spanning the window

#### Scenario: Saving and cancelling the draft

- **WHEN** a person edits objectives or key results and clicks **Save**
- **THEN** the changes commit and the inventory closes
- **WHEN** they instead click **Cancel** or press Escape
- **THEN** the changes are discarded, the inventory closes and the previous reading returns
- **AND** switching boards while the draft is open is refused

#### Scenario: Editing a period while reading

- **WHEN** a writer manages a period from the Periods window while the portfolio board is reading
- **THEN** the period’s name and window can be saved or its empty row removed without entering Edit objectives
- **AND** **Cancel** leaves the period unchanged
- **AND** the editing toolbar does not offer period management controls

### Requirement: Objective cards show mapped details under one Initiatives heading

Each read-mode portfolio objective card SHALL show its mapped initiatives under one **Initiatives**
heading with the mapped count. The Edit objectives inventory SHALL NOT show mapped initiative
details or initiative flows.

#### Scenario: Editing objectives with mapped initiatives

- **WHEN** a writer opens Edit objectives on an objective with mapped initiatives
- **THEN** the inventory shows only objective name, description and key result fields
- **AND** no Initiatives heading, mapped details or initiative flow is drawn in the editor

### Requirement: Portfolio at a glance has no Period column

**Portfolio at a glance** SHALL draw Objective, Key results, Coverage, Progress and Health columns
for the selected period's objectives and SHALL NOT draw a Period column or repeat each row's
period name, window, phase or time reading. Period phase and time SHALL be read in the period
summary.

#### Scenario: The glance omits periods

- **WHEN** a person opens a portfolio board
- **THEN** **Portfolio at a glance** has no **Period** column
- **AND** each row shows only the objective, key results, coverage, progress and health
- **AND** no period phase or time reading is drawn inside a row

#### Scenario: Period readings remain above the glance

- **WHEN** a portfolio has past, active and upcoming periods
- **THEN** their phase and time readings appear in the period summary
- **AND** the glance rows are the objectives of the period selected in the picker

### Requirement: Portfolio surfaces use Soft Tint and Cap headers

Read-mode portfolio objective cards and the read-mode period summary SHALL wear the Soft Tint +
Cap style used on team-board cards: a 3px violet top cap over a soft violet strip inside a
uniform 1px border. They SHALL NOT draw the older 4px left-edge accent border. Edit objectives
inventory cards SHALL use plain form chrome without that header.

#### Scenario: Objective cards match team-board headers

- **WHEN** a person opens a portfolio board
- **THEN** each read-mode objective card has a 3px violet top cap over its tinted header strip
- **AND** its left border is the same 1px hairline as its other edges, with no left accent stripe
- **AND** the Edit objectives inventory cards are plain fields with no card header

#### Scenario: Period panels use the same cap

- **WHEN** a person reads the period summary
- **THEN** the period summary wears a 3px violet top cap
- **AND** it draws no left accent border
- **AND** Edit objectives shows only objective inventory fields and no period header

## ADDED Requirements

### Requirement: Edit objectives is a focused objective inventory

**Edit objectives** SHALL be a full-screen inventory surface. Beside the top-bar Save/Cancel
actions and the compact period picker and New objective control, each objective SHALL show only
its objective name, description and key results fields, with compact reorder/delete actions.
Reading dashboards, status controls, mapped initiative details, initiative flows and period
headers SHALL be absent. Move/copy period controls SHALL sit behind a small per-objective
period-options disclosure.

#### Scenario: Only objective fields are shown

- **WHEN** a writer opens **Edit objectives**
- **THEN** each objective shows Objective name, Description and Key results fields
- **AND** no reading health/progress tiles, warning callout, status picker, mapped initiative details, initiative flow or period header is drawn
- **AND** the board behind is not visible through the full-screen inventory

#### Scenario: Period move/copy stays tucked away

- **WHEN** a writer opens an objective's period-options disclosure
- **THEN** the period picker and Copy to next period action appear
- **AND** they remain part of the objective draft until Save or Cancel
