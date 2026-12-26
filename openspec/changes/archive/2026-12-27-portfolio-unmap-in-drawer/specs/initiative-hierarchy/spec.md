## RENAMED Requirements

- FROM: `### Requirement: Portfolio objectives map and unmap eligible initiatives directly`
- TO: `### Requirement: Portfolio objectives map eligible initiatives directly`

## MODIFIED Requirements

### Requirement: Portfolio objectives map eligible initiatives directly

With `objective.write`, each portfolio objective SHALL offer **Map an initiative** directly while reading and inside Edit objectives. The picker SHALL select active root initiatives only. Mapping SHALL set objective attribution only; parent relationships are unchanged. Portfolio objective cards and Edit objectives mapped rows SHALL NOT offer controls to unmap an initiative; its objective is changed or cleared from the side drawer's **Parent** selector.

#### Scenario: Mapping from an objective while reading

- **WHEN** a writer with `objective.write` opens a portfolio objective and chooses **Map an initiative**
- **THEN** they can search for and choose an eligible root initiative without entering Edit objectives
- **AND** the objective shows the mapped initiative and its mapped count
- **AND** the mapping survives a reload

#### Scenario: A read-only viewer

- **WHEN** a user without `objective.write` reads a portfolio board
- **THEN** the direct mapping control is not offered

#### Scenario: Removing a mapping

- **WHEN** a person removes an initiative from its objective
- **THEN** the portfolio objective card offers no remove or unmap button
- **AND** the initiative's side drawer Parent selector can choose No parent or another objective
- **AND** its parent relationship is unchanged
