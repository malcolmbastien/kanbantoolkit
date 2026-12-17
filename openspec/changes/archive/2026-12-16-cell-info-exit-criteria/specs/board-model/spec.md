## ADDED Requirements

### Requirement: A cell's info tooltip lists its exit criteria below its policy

A cell header SHALL offer its info control when the cell has a policy, exit criteria, or both. The
tooltip SHALL show **Policy** when a policy exists and a new **Exit criteria** section below it
listing the cell's criteria in order when it lists any; a criteria-only cell SHALL show that
section alone. It SHALL NOT change any card, count, placement, rollup or WIP.

#### Scenario: Policy and exit criteria

- **WHEN** a person opens the info tooltip of a cell with a policy and exit criteria
- **THEN** the policy reads first and the exit criteria appear in a new section below it

#### Scenario: Exit criteria without a policy

- **WHEN** a cell lists exit criteria but has no policy
- **THEN** its info control is offered and the tooltip shows the exit criteria section alone

#### Scenario: Neither policy nor criteria

- **WHEN** a cell has neither a policy nor exit criteria
- **THEN** no info control is drawn in its header
