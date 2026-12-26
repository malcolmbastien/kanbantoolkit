## ADDED Requirements

### Requirement: The workspace-home brand control has no outline

On the workspace dashboard, the Kanban Toolkit brand control SHALL NOT draw an outline or ring around its logo and product name in either top bar. It SHALL keep only its subtle active surface fill.

#### Scenario: Wide workspace dashboard

- **WHEN** a person opens Workspace Home on a wide window
- **THEN** the brand button has the active surface fill and no ring outline

#### Scenario: Narrow workspace dashboard

- **WHEN** the same workspace opens in a narrow window
- **THEN** the brand icon button has the active surface fill and no ring outline
