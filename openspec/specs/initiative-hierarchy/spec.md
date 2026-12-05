# initiative-hierarchy Specification

## Purpose

Defines the one hierarchy position an initiative can occupy: a root that serves an objective, a child that inherits one, or neither — never both.

## Requirements

### Requirement: A mapped initiative stays a root

An initiative mapped to an objective SHALL NOT be given a parent initiative.

#### Scenario: The drawer refuses a mapped initiative

- **WHEN** a person opens the Parent section of an initiative that serves an objective
- **THEN** it explains that the initiative stays top-level and offers to clear the objective
- **AND** it does not draw a parent picker with no candidates

#### Scenario: The card menu does not start a dead pick

- **WHEN** a person opens the card menu for a mapped initiative
- **THEN** it names the objective that keeps the initiative at the top
- **AND** it does not offer `Set parent…`

#### Scenario: The store refuses the write

- **WHEN** a mapped initiative is asked to roll up under another initiative by any path
- **THEN** the parent is not changed
- **AND** the refusal names the objective and the way to resolve it

### Requirement: Clearing the objective enables a parent

An initiative that no longer serves an objective SHALL be eligible for a parent, subject to the other hierarchy rules.

#### Scenario: Clearing the objective

- **WHEN** a person clears a mapped initiative's objective
- **THEN** the parent picker opens with the initiatives that can be its parent
- **AND** the initiative can then be rolled up under one of them

### Requirement: A nested initiative does not also serve an objective

An initiative with a parent SHALL inherit that parent's objective through the decomposition and SHALL NOT be mapped separately.

#### Scenario: A nested initiative in the Strategic impact section

- **WHEN** a person reads the Strategic impact section of a nested initiative
- **THEN** it says the parent carries the objective
- **AND** it offers no objective picker
