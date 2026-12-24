## MODIFIED Requirements

### Requirement: A mapped initiative stays a root

An initiative mapped to an objective SHALL NOT be given a parent initiative.

#### Scenario: The drawer refuses a mapped initiative

- **WHEN** a person opens Overview for an initiative that serves an objective and expands Details
- **THEN** the Parent field names that objective with its period and board
- **AND** initiatives in the selector are disabled with a reason to choose No parent first

#### Scenario: The card menu does not start a dead pick

- **WHEN** a person opens the card menu for a mapped initiative
- **THEN** it names the objective that keeps the initiative at the top
- **AND** it does not offer `Set parent…`

#### Scenario: The store refuses the write

- **WHEN** a mapped initiative is asked to roll up under another initiative by any path
- **THEN** the parent is not changed
- **AND** the refusal names the objective and the way to resolve it

### Requirement: Overview puts the Parent selector below Priority

When the Overview **Details** are expanded, the card drawer's **Overview** SHALL place a **Parent**
field directly below the Priority/Type row in the properties grid. It SHALL render a dropdown
selector naming the current parent initiative or objective with its metadata, or **Choose a
parent** when none is set.

#### Scenario: A card or initiative with a parent

- **WHEN** a person opens Overview for an item with a parent and expands Details
- **THEN** the Parent field sits below Priority
- **AND** its selector names the parent initiative with its kind and board

#### Scenario: A mapped initiative

- **WHEN** a person opens Overview for an initiative that serves an objective and expands Details
- **THEN** the Parent selector names that objective with its period and board
