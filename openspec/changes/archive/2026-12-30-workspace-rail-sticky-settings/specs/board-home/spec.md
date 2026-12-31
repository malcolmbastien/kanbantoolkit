## MODIFIED Requirements

### Requirement: Workspace views share the Workspace Home rail

Today, Files and Workspace settings SHALL render inside the same workspace shell and left rail as
Workspace Home. The active place SHALL be marked, the foot entry SHALL read **Workspace settings**
and SHALL stay pinned in a sticky footer while the rest of the rail scrolls, and choosing a
category or label from another workspace view SHALL open Workspace Home showing that selection.

#### Scenario: Today and Files keep the rail

- **WHEN** a person opens Today or Files
- **THEN** the left rail is present with that place marked as current
- **AND** All boards, Templates when permitted, Categories, Labels and Workspace settings remain reachable

#### Scenario: Workspace settings keeps the rail

- **WHEN** a person opens Workspace settings
- **THEN** the rail is present with Workspace settings marked as current

#### Scenario: Workspace settings stays pinned in the rail

- **WHEN** the rail is taller than the window or the Categories and Labels lists overflow
- **THEN** Workspace settings stays visible in a footer pinned to the bottom of the rail
- **AND** the rail's navigation, Categories and Labels scroll above it

#### Scenario: A category chosen from Today

- **WHEN** a person chooses a category in the rail while reading Today
- **THEN** Workspace Home opens showing that category as its title and selection
