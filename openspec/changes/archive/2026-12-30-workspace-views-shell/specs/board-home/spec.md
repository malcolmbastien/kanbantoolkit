## ADDED Requirements

### Requirement: Workspace views share the Workspace Home rail

Today, Files and Workspace settings SHALL render inside the same workspace shell and left rail as Workspace Home. The active place SHALL be marked, the foot entry SHALL read **Workspace settings**, and choosing a category or label from another workspace view SHALL open Workspace Home with that filter.

#### Scenario: Today and Files keep the rail

- **WHEN** a person opens Today or Files
- **THEN** the left rail is present with that place marked as current
- **AND** All boards, Templates when permitted, Categories, Labels and Workspace settings remain reachable

#### Scenario: Workspace settings keeps the rail

- **WHEN** a person opens Workspace settings
- **THEN** the rail is present with Workspace settings marked as current

#### Scenario: A category chosen from Today

- **WHEN** a person chooses a category in the rail while reading Today
- **THEN** Workspace Home opens filtered to that category

### Requirement: Workspace settings presents a workspace overview

Workspace settings SHALL carry the heading **Workspace settings** and its tabs. A workspace administrator SHALL see the Workspace tab as two columns: **This workspace** and **Workspace data** on the left, and **At a glance** factual counts plus **Recent snapshots** on the right. The demo and roles without workspace administration SHALL keep only their permitted tabs.

#### Scenario: A workspace administrator opens Workspace settings

- **WHEN** a workspace administrator signs in and opens Workspace settings
- **THEN** the Workspace tab shows This workspace, Workspace data, At a glance and Recent snapshots
- **AND** At a glance shows Boards, Cards, Initiatives and People counts and Recent snapshots offers Restore

#### Scenario: The demo opens Workspace settings

- **WHEN** a person using the browser-only demo opens Workspace settings
- **THEN** it shows Snapshots and Workspace data tabs without a Workspace tab
- **AND** the heading reads Workspace settings

#### Scenario: A workspace name is saved

- **WHEN** a workspace administrator changes the name in This workspace and saves
- **THEN** the saved confirmation appears and the new name survives a reload
