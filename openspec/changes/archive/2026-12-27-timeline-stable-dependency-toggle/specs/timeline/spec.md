## MODIFIED Requirements

### Requirement: Timeline dependency layers show and narrow

The timeline SHALL offer a show/hide dependency toggle and a conflicts-only toggle in the reading toolbar, with the legend beside the toggle and the toggle staying put when the legend appears. Conflicts-only SHALL hide clear lines without touching wait-for `ItemLink`s. Collapsed or off-screen endpoints SHALL show no hidden-dependency notice, list, control or menu. Visibility and conflicts-only live in `tldeps`, `tlconflict` and saved views.

#### Scenario: Conflicts-only on a clean sequence

- **WHEN** a person turns Conflicts only on with only clear dependencies in view
- **THEN** the lines disappear and the links remain in the workspace
- **AND** the link carries `tlconflict=1`

#### Scenario: Collapsing a lane that holds both ends of a link

- **WHEN** a person collapses the lane holding a blocker and its dependent
- **THEN** the line disappears
- **AND** no hidden-dependency control, notice or detail bar appears

#### Scenario: An off-screen endpoint on the same board

- **WHEN** both endpoints live on the same board and the current zoom or scroll puts one off screen
- **THEN** the visible line layer updates with no hidden-dependency control or notice

#### Scenario: No hidden dependencies

- **WHEN** every dependency endpoint is in the visible axis and no lane holding an endpoint is collapsed
- **THEN** no hidden-dependency control is shown

#### Scenario: Dependency reading controls stay together

- **WHEN** Dependencies is shown on the Timeline
- **THEN** its toggle and sequence-clear/dates-overlap legend sit together in the reading toolbar
- **AND** the toggle is not beside the Today and scale controls

#### Scenario: Toggle position stays fixed

- **WHEN** a person activates or deactivates Dependencies so the legend appears or disappears
- **THEN** the Dependencies toggle keeps the same position
