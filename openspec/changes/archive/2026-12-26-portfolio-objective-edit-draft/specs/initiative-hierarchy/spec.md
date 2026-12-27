## MODIFIED Requirements

### Requirement: Portfolio objectives map eligible initiatives directly

With `objective.write`, each portfolio objective SHALL offer **Map an initiative** directly while
reading, never inside **Edit objectives**. The picker SHALL select active root initiatives only.
Mapping SHALL set objective attribution only; parent relationships are unchanged. Portfolio
objective cards and Edit objectives mapped rows SHALL NOT offer controls to unmap an initiative;
its objective is changed or cleared from the side drawer's **Parent** selector.

#### Scenario: Mapping from an objective while reading

- **WHEN** a writer with `objective.write` opens a portfolio objective and chooses **Map an initiative**
- **THEN** they can search for and choose an eligible root initiative without entering Edit objectives
- **AND** the objective shows the mapped count and draws the mapped initiative in its flow below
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
- **THEN** no **Map an initiative** control is shown on any objective card
- **AND** mapping remains available after leaving the editor

## ADDED Requirements

### Requirement: Edit objectives is a Save or Cancel draft

Choosing **Edit objectives** SHALL open a non-persisted draft of periods, objectives and key
results. The secondary bar SHALL show the same **Save**/**Cancel** pair as Edit layout, Save
disabled until changed; Save commits, Cancel discards, and board switches are refused while
drafting. Only the editing period header SHALL show, editing fields SHALL stay compact, and **Edit
period** SHALL be available on the read-mode period summary.

#### Scenario: Entering and leaving the objective editor

- **WHEN** a person opens **Edit objectives**
- **THEN** Save is disabled until a change is made and Cancel is offered
- **AND** the read-mode period summary is not drawn beside the editing period header
- **AND** the editing title, description and key result fields stay compact rather than spanning the window

#### Scenario: Saving and cancelling the draft

- **WHEN** a person edits periods, objectives or key results and clicks **Save**
- **THEN** the changes commit and the draft closes
- **WHEN** they instead click **Cancel**
- **THEN** the changes are discarded and the previous reading returns
- **AND** switching boards while the draft is open is refused

#### Scenario: Editing a period while reading

- **WHEN** a writer clicks **Edit period** on the read-mode period summary
- **THEN** the period’s name and window fields open in place and **Save period** commits them without entering Edit objectives
- **AND** **Cancel** leaves the period unchanged
