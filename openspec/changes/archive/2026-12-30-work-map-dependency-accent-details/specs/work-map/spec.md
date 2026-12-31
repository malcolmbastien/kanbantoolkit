## ADDED Requirements

### Requirement: External dependencies wear a red accent

The Work map SHALL render external dependency nodes, dashed dependency edges, list sections and
legend in a red/rose accent distinct from the amber **Discovery** group on team boards. A Program
Work map SHALL use the same rose accent for team dependency edges and rows.

#### Scenario: Red dependency accent distinct from Discovery

- **WHEN** a team Work map has an external blocker beside a Discovery group
- **THEN** blocker nodes, dashed dependency edges and the dependency legend use the red/rose accent
- **AND** Discovery keeps its amber styling
- **AND** Program team dependency edges use the same rose dependency accent

### Requirement: External blocker details and open actions

Selecting an external blocker SHALL show its team, stage, owners or **Unassigned**, description,
priority, target and due dates, blocked reason and external link when present. The inspector SHALL
offer an **Open blocker** action, and its **Waits on** and **Required by** rows SHALL offer open
actions to open related items in the normal drawer while keeping the Work map reading.

#### Scenario: Reading and opening an external blocker

- **WHEN** a person selects an external dependency card with a description, priority, dates, blocked reason and external link
- **THEN** the inspector shows those details and the external link
- **AND** **Open blocker** opens the blocker in the normal drawer while keeping the Work map reading

#### Scenario: Opening related dependency links

- **WHEN** a person uses an open action on a **Waits on** or **Required by** row
- **THEN** that related external blocker or local initiative opens in the normal drawer
- **AND** the Work map itself remains read-only and the selection stays in place
