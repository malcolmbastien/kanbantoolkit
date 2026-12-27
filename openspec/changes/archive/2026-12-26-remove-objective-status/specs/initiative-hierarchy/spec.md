## REMOVED Requirements

### Requirement: Edit objectives edits in place in the main portfolio UI

**Reason**: Objective status no longer exists; the Edit objectives card shows name, description
and key results without a Status picker while keeping its top-right move/delete controls and
period options.

**Migration**: See **Edit objectives edits in place without an objective status** below.

## MODIFIED Requirements

### Requirement: Objective cards show mapped details under one Mapped initiatives heading

The focused read-mode objective detail SHALL show its mapped initiatives under one **Mapped
initiatives (N)** heading with the mapped count and the **Map an initiative** picker, with no hint
line. Edit objectives SHALL NOT show mapped initiative details or initiative flows.

#### Scenario: Reading an objective's mapped work

- **WHEN** a person reads a focused objective detail on a portfolio board
- **THEN** its mapped initiatives sit under one Mapped initiatives heading with the mapped count
- **AND** no expand-hint line is drawn above the list
- **AND** the mapped initiative rows are the one place those initiatives are listed

#### Scenario: Editing objectives with mapped initiatives

- **WHEN** a writer opens Edit objectives on an objective with mapped initiatives
- **THEN** the editing fields show only objective name, description and key result fields
- **AND** no Mapped initiatives heading, mapped details or initiative flow is drawn while editing

## ADDED Requirements

### Requirement: Edit objectives edits in place without an objective status

**Edit objectives** SHALL edit the selected objective in place in the focused panel with the
summary, picker, rail and panel visible and an Add objective bar. Each objective shows Objective
name, Description and Key results fields, a top-right group of **Move up**, **Move down** and rose
**Delete** buttons, plus period options; it carries no status field or Status picker. No reading
tiles, mapping, mapped initiatives, flows or card headers appear, and no dialog opens.

#### Scenario: Only objective fields are shown

- **WHEN** a writer opens **Edit objectives**
- **THEN** the selected objective's focused panel shows Objective name, Description and Key results fields
- **AND** no Status picker or objective status chip is drawn
- **AND** no reading health/progress tiles, warning callout, mapped initiative details, mapping control, initiative flow or objective card header is drawn while editing
- **AND** no editor dialog or full-screen surface opens

#### Scenario: Clear top-right edit controls

- **WHEN** a writer reads the editing objective card on a wide window
- **THEN** a bordered control group in the top right shows labelled **Move up** and **Move down** buttons
- **AND** a separate **Delete** button wears a rose/red-tinted treatment
- **AND** on a narrow window the controls keep their accessible names while showing icons alone

#### Scenario: Selecting and adding objectives while editing

- **WHEN** a writer selects a different rail item or adds a new objective
- **THEN** the focused panel shows that objective's editable fields
- **AND** a newly added objective appears in the rail for the selected period and becomes the focused draft

#### Scenario: Period move/copy stays tucked away

- **WHEN** a writer opens an objective's period-options disclosure
- **THEN** the period picker and Copy to next period action appear
- **AND** they remain part of the objective draft until Save or Cancel
