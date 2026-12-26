## ADDED Requirements

### Requirement: The workspace type filter wears the board-type icons

The Workspace Home **Filter boards by type** buttons SHALL show each board type's own icon in
that type's colour — Team's Users icon, Program's Network icon and Portfolio's Layers icon —
beside its label and count instead of a colour dot. The All filter SHALL remain text only.

#### Scenario: Reading the type filter

- **WHEN** a person opens Workspace Home with boards
- **THEN** Team shows the Users icon, Program shows the Network icon and Portfolio shows the Layers icon
- **AND** no colour dot is drawn in the filter

#### Scenario: Selecting a type keeps its icon

- **WHEN** a person selects Team in the type filter
- **THEN** the list narrows to Team boards
- **AND** the Team filter keeps its icon and pressed state
