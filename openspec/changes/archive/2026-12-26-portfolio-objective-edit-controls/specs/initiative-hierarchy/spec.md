## MODIFIED Requirements

### Requirement: Edit objectives edits in place in the main portfolio UI

**Edit objectives** SHALL edit the selected objective in place in the focused panel, keeping the
summary, picker, rail and panel visible, with an Add objective bar for the selected period. Each
objective shows only Objective name, Description and Key results fields, a top-right group of
**Move up**, **Move down** and rose **Delete** buttons, and a period-options disclosure; no
reading tiles, status pickers, mapping, mapped initiatives, flows or card headers appear, and no
separate dialog opens.

#### Scenario: Only objective fields are shown

- **WHEN** a writer opens **Edit objectives**
- **THEN** the selected objective's focused panel shows Objective name, Description and Key results fields
- **AND** no reading health/progress tiles, warning callout, status picker, mapped initiative details, mapping control, initiative flow or objective card header is drawn while editing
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
