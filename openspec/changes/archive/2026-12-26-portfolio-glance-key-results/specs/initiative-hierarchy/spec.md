## MODIFIED Requirements

### Requirement: Portfolio objectives map eligible initiatives directly

With `objective.write`, each portfolio objective SHALL offer **Map an initiative** directly while
reading and inside Edit objectives. The picker SHALL select active root initiatives only. Mapping
SHALL set objective attribution only; parent relationships are unchanged. Portfolio objective
cards and Edit objectives mapped rows SHALL NOT offer controls to unmap an initiative; its objective
is changed or cleared from the side drawer's **Parent** selector.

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

## ADDED Requirements

### Requirement: Read-mode objective mapping shows mapped work only in its flow

While reading a portfolio, mapped initiatives SHALL be read in the objective's flow beneath the
**Map an initiative** control and its mapped count. A secondary pill list of mapped initiative
titles SHALL NOT sit beside the control.

#### Scenario: No secondary mapped-initiative list

- **WHEN** an objective has mapped initiatives while reading the portfolio
- **THEN** the mapped count and the objective's flow below show that work
- **AND** no pill list of mapped initiative titles is drawn beside **Map an initiative**

### Requirement: Portfolio at a glance lists each objective's key results

**Portfolio at a glance** SHALL show a **Key results** cell on every objective row, listing that
objective's key-result statements in their authored order. An objective with no key results SHALL
show an em dash in the cell. Key results SHALL update with the objective's live list and SHALL NOT
change coverage, completeness or health, which come only from the work below.

#### Scenario: Reading key results at a glance

- **WHEN** a person opens a portfolio board with key results on its objectives
- **THEN** **Portfolio at a glance** has a **Key results** column
- **AND** each objective row lists its own statements in authored order
- **AND** an objective with none shows **—**

#### Scenario: Adding a key result updates the glance

- **WHEN** a person adds or edits a key result in **Edit objectives**
- **THEN** the objective's row in **Portfolio at a glance** shows the changed statement
- **AND** its coverage, progress and health stay derived from the work below
