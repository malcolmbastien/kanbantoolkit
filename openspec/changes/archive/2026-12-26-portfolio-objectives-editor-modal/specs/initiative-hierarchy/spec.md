## MODIFIED Requirements

### Requirement: Portfolio at a glance lists each objective's key results

**Portfolio at a glance** SHALL show a **Key results** cell on every objective row, listing that
objective's key-result statements in their authored order. An objective with no key results SHALL
show an em dash in the cell. Key results SHALL update from the saved objective list and SHALL NOT
change coverage, completeness or health, which come only from the work below.

#### Scenario: Reading key results at a glance

- **WHEN** a person opens a portfolio board with key results on its objectives
- **THEN** **Portfolio at a glance** has a **Key results** column
- **AND** each objective row lists its own statements in authored order
- **AND** an objective with none shows **—**

#### Scenario: Adding a key result updates the glance

- **WHEN** a person adds or edits a key result in **Edit objectives** and saves the draft
- **THEN** the objective's row in **Portfolio at a glance** shows the changed statement
- **AND** while the draft is open the reading board behind the modal stays on the saved list
- **AND** its coverage, progress and health stay derived from the work below

### Requirement: Edit objectives is a Save or Cancel draft

Choosing **Edit objectives** SHALL open a non-persisted draft in a modal over the reading board,
with Save and Cancel in its footer (Save disabled until changed). The scrollable body holds the
selected period's picker, header, editable objective cards and key results. Save commits and
closes; Cancel, Escape or backdrop closes and discards. Board switches while drafting are refused;
the board behind stays on saved data and the toolbar has no period management.

#### Scenario: Entering and leaving the objective editor

- **WHEN** a person opens **Edit objectives**
- **THEN** a modal dialog appears over the reading board with Save disabled until a change and Cancel offered
- **AND** the reading board remains behind the scrim on its saved state
- **AND** the editing title, description and key result fields stay compact rather than spanning the window

#### Scenario: Saving and cancelling the draft

- **WHEN** a person edits objectives or key results and clicks **Save**
- **THEN** the changes commit and the modal closes
- **WHEN** they instead click **Cancel**, press Escape or click the backdrop
- **THEN** the changes are discarded, the modal closes and the previous reading returns
- **AND** switching boards while the draft is open is refused

#### Scenario: Editing a period while reading

- **WHEN** a writer manages a period from the Periods window while the portfolio board is reading
- **THEN** the period’s name and window can be saved or its empty row removed without entering Edit objectives
- **AND** **Cancel** leaves the period unchanged
- **AND** the editing toolbar does not offer period management controls
