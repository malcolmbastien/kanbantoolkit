## RENAMED Requirements

- FROM: `### Requirement: Edit objectives is a focused objective inventory`
- TO: `### Requirement: Edit objectives edits in place in the main portfolio UI`

## REMOVED Requirements

### Requirement: Portfolio at a glance lists each objective's key results

**Reason**: There is no separate Portfolio at a glance table; the Objectives rail and focused
objective detail already carry each objective's key results and derived reading.

**Migration**: See **Focused objective detail shows its derived reading** and **Portfolio board
uses a master-detail objective inspector**.

### Requirement: Portfolio at a glance has no Period column

**Reason**: There is no separate Portfolio at a glance table; the period summary's picker selects
the objectives shown in the rail and focused detail.

**Migration**: See **Portfolio reads one objective set per period** and **Portfolio board uses a
master-detail objective inspector**.

### Requirement: Portfolio objective cards show their derived reading

**Reason**: Glance-specific wording is replaced by the focused objective detail requirement; the
separate Portfolio at a glance table no longer exists.

**Migration**: See **Focused objective detail shows its derived reading** below.

## ADDED Requirements

### Requirement: Focused objective detail shows its derived reading

The focused objective detail SHALL show its derived reading: health pill (including **No
coverage**), percentage, bounded progress bar and done/total, description and key results as
statements. At Risk or Watch adds a compact callout naming the serving initiative and rule. Mapped
initiatives and the picker sit at the bottom as the stage-grouped status list; rail entries mirror
the health and progress reading at compact height.

#### Scenario: Card reading matches the rail

- **WHEN** a person selects an objective on a portfolio board
- **THEN** its focused detail panel shows the same health level and progress percentage as its rail item
- **AND** its key results are listed as statements

#### Scenario: At-risk work is explained on the card

- **WHEN** an objective’s serving initiative raises a risk rule such as a blocked card below it
- **THEN** its detail panel shows **At risk** and a callout naming the initiative and that rule
- **AND** the same reason is behind the rail item's At risk reading

#### Scenario: An objective with no mapping

- **WHEN** no initiative is mapped to an objective
- **THEN** its detail panel shows **No coverage** and draws no progress bar
- **AND** it says that no initiative is mapped to it

#### Scenario: An objective card is a mini dashboard

- **WHEN** a person reads a selected objective's detail panel on a wide portfolio board
- **THEN** the health, progress and warning tiles are compact rather than spanning the panel
- **AND** the progress bars have short bounded widths
- **AND** the mapped initiatives, mapping picker and status list sit at the bottom of the panel

## MODIFIED Requirements

### Requirement: Portfolio objectives map eligible initiatives directly

With `objective.write`, each focused portfolio objective SHALL offer **Map an initiative** directly
while reading, never inside **Edit objectives**. The picker selects active root initiatives only.
Mapping sets objective attribution only; parent relationships are unchanged. Objective cards and
Edit objectives fields SHALL NOT offer controls to unmap an initiative; its objective is
changed or cleared from the side drawer's **Parent** selector.

#### Scenario: Mapping from an objective while reading

- **WHEN** a writer with `objective.write` opens a portfolio objective and chooses **Map an initiative**
- **THEN** they can search for and choose an eligible root initiative without entering Edit objectives
- **AND** the objective shows the mapped count and draws the mapped initiative in its status list below
- **AND** the mapping survives a reload

#### Scenario: A read-only viewer

- **WHEN** a user without `objective.write` reads a portfolio board
- **THEN** the direct mapping control is not offered

#### Scenario: Removing a mapping

- **WHEN** a person removes an initiative from its objective
- **THEN** the portfolio objective card offers no remove or unmap button
- **AND** the initiative's side drawer Parent selector can choose No parent or another objective
- **AND** its parent relationship is unchanged

#### Scenario: Mapping is absent while editing objectives

- **WHEN** a writer opens **Edit objectives** on a portfolio board
- **THEN** no **Map an initiative** control is shown in the editing fields
- **AND** mapping remains available after leaving the editor

### Requirement: Edit objectives is a Save or Cancel draft

Choosing **Edit objectives** SHALL open a non-persisted draft in place on the main board, with
**Save** and **Cancel** in the secondary bar (Save disabled until changed). Save commits; Cancel or
Escape discards. The summary, period picker, rail and focused panel stay visible, no separate editor
surface opens, the Periods action is hidden, and board switches are refused while drafting.

#### Scenario: Entering and leaving the objective editor

- **WHEN** a person opens **Edit objectives**
- **THEN** the board stays in the main UI with Save disabled until a change and Cancel offered in the secondary bar
- **AND** no separate editor dialog or full-screen surface appears
- **AND** the period summary, its period picker, the Objectives rail and the focused panel remain visible
- **AND** the Add objective bar appears while the editing fields stay compact rather than spanning the window

#### Scenario: Saving and cancelling the draft

- **WHEN** a person edits objectives or key results and clicks **Save**
- **THEN** the changes commit and the board returns to reading
- **WHEN** they instead click **Cancel** or press Escape
- **THEN** the changes are discarded, the board returns to reading and the previous objective values show
- **AND** switching boards while the draft is open is refused

#### Scenario: Editing a period while reading

- **WHEN** a writer manages a period from the Periods window while the portfolio board is reading
- **THEN** the period’s name and window can be saved or its empty row removed without entering Edit objectives
- **AND** **Cancel** leaves the period unchanged
- **AND** the Edit objectives bar offers no period creation, edit or delete controls

### Requirement: Portfolio periods are managed in the Periods window

A writer SHALL manage periods in a separate **Periods** dialog opened from the secondary bar beside
**Edit objectives** while reading, without entering Edit objectives. The dialog SHALL list periods
by name, phase, window and committed objective count, offering **New period**, inline
**Edit period**, and **Delete period** visible on every row. **Delete period** SHALL be disabled
with a reason while objectives are committed. The Add objective bar SHALL show no objective cap or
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

### Requirement: Objective cards show mapped details under one Initiatives heading

The focused read-mode objective detail SHALL show its mapped initiatives under one **Initiatives**
heading with the mapped count and the **Map an initiative** picker. Edit objectives SHALL NOT show
mapped initiative details or initiative flows.

#### Scenario: Reading an objective's mapped work

- **WHEN** a person reads a focused objective detail on a portfolio board
- **THEN** its mapped initiatives sit under one Initiatives heading with the mapped count
- **AND** the initiative status list is the one place those initiatives are listed

#### Scenario: Editing objectives with mapped initiatives

- **WHEN** a writer opens Edit objectives on an objective with mapped initiatives
- **THEN** the editing fields show only objective name, description and key result fields
- **AND** no Initiatives heading, mapped details or initiative flow is drawn while editing

### Requirement: Portfolio period picker shows names above dates

The period summary SHALL use a wide period picker whose trigger and options show the period name
on its own line above its dates, unobstructed. The summary picker SHALL switch the displayed period
both while reading and while **Edit objectives** is open, where the selected period is also the
period a new objective joins. The Add objective bar SHALL NOT duplicate the period picker or offer
period creation, edit or delete controls.

#### Scenario: Picker names and dates are unobstructed

- **WHEN** a person opens the period picker on the read-mode portfolio summary
- **THEN** the trigger shows the selected period’s name on one line and its dates on another
- **AND** every option shows its name above its dates without clipping
- **AND** choosing an option switches the displayed period

#### Scenario: Editing objectives keeps only the picker

- **WHEN** a writer opens Edit objectives
- **THEN** the period summary's period picker remains visible and switches the objective set being edited
- **AND** a new objective joins the selected period without a second period picker in the Add objective bar
- **AND** New period, Edit period and Delete period are not on the board or Add objective bar

### Requirement: Portfolio reads one objective set per period

Every objective SHALL belong to exactly one period through `Objective.periodId`. The period
selected in the read summary's picker SHALL drive the **Objectives** rail, the focused objective
detail and the strategy map, which SHALL show only that period's objectives. In **Edit
objectives**, the same selected period SHALL show only that period's objective set for editing. A
period with no objectives SHALL name itself in the empty state.

#### Scenario: Switching periods changes the objective set

- **WHEN** a portfolio has objectives in several periods and a person chooses another period
- **THEN** the summary, **Objectives** rail and focused objective detail show only the newly selected period's objectives
- **AND** the previous period's objectives are no longer drawn

#### Scenario: Editing shows the selected period's set

- **WHEN** a writer opens **Edit objectives**
- **THEN** only the selected period's objective set is editable in the rail and focused panel
- **AND** changing the summary period picker switches the visible objective set

#### Scenario: An empty period

- **WHEN** the selected period has no objectives
- **THEN** the rail and focused detail draw no objective cards or rows
- **AND** the empty state names the selected period

### Requirement: Portfolio surfaces use Soft Tint and Cap headers

The focused read-mode objective detail card and the read-mode period summary SHALL wear the Soft
Tint + Cap style used on team-board cards: a 3px violet top cap over a soft violet strip inside a
uniform 1px border. Rail entries SHALL stay quiet compact cards, and Edit objectives fields keep
plain form chrome with no card header. The period summary stays visible while editing.

#### Scenario: Objective cards match team-board headers

- **WHEN** a person opens a portfolio board
- **THEN** the focused detail card has a 3px violet top cap over its tinted header strip
- **AND** its left border is the same 1px hairline as its other edges, with no left accent stripe
- **AND** rail entries and Edit objectives fields draw no card header

#### Scenario: Period panels use the same cap

- **WHEN** a person reads the period summary while reading or editing objectives
- **THEN** the period summary wears a 3px violet top cap
- **AND** it draws no left accent border
- **AND** Edit objectives shows only objective fields with plain form chrome and no card header

### Requirement: Edit objectives edits in place in the main portfolio UI

**Edit objectives** SHALL edit the selected objective in the main portfolio UI's focused panel,
keeping the summary, picker, rail and panel visible, with an Add objective bar for the selected
period. Each editing objective shows only Objective name, Description and Key results fields,
reorder/delete controls and a period-options disclosure. Reading tiles, status pickers, mapping
controls, mapped initiatives, initiative flows and card headers are absent; no separate dialog
opens.

#### Scenario: Only objective fields are shown

- **WHEN** a writer opens **Edit objectives**
- **THEN** the selected objective's focused panel shows Objective name, Description and Key results fields
- **AND** no reading health/progress tiles, warning callout, status picker, mapped initiative details, mapping control, initiative flow or objective card header is drawn while editing
- **AND** no editor dialog or full-screen surface opens

#### Scenario: Selecting and adding objectives while editing

- **WHEN** a writer selects a different rail item or adds a new objective
- **THEN** the focused panel shows that objective's editable fields
- **AND** a newly added objective appears in the rail for the selected period and becomes the focused draft

#### Scenario: Period move/copy stays tucked away

- **WHEN** a writer opens an objective's period-options disclosure
- **THEN** the period picker and Copy to next period action appear
- **AND** they remain part of the objective draft until Save or Cancel

### Requirement: Portfolio board uses a master-detail objective inspector

Below the period summary, the selected period's objectives SHALL form a master-detail inspector.
No separate Portfolio at a glance table SHALL be drawn. A left **Objectives** rail shows every
objective at one uniform compact height with title, health, progress and mapped-initiative count;
the right renders exactly one focused detail panel. Rail items focus their objective; a period
switch focuses its first; narrow windows stack rail above detail.

#### Scenario: Uniform objective rail

- **WHEN** a portfolio period contains several objectives
- **THEN** every rail item has the same compact height
- **AND** each shows its objective title, health, progress and mapped-initiative count

#### Scenario: No duplicate glance table

- **WHEN** a person opens a portfolio board
- **THEN** the board shows the period summary and master-detail inspector
- **AND** no separate Portfolio at a glance table or coverage grid is drawn

#### Scenario: Selecting an objective focuses its detail

- **WHEN** a person selects a different objective in the rail
- **THEN** the right detail panel shows only that objective's reading, key results and initiatives
- **AND** the selected rail item is marked pressed
