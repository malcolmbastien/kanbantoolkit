## REMOVED Requirements

### Requirement: Other board types keep their flat reading

## ADDED Requirements

### Requirement: A Team or Portfolio timeline expands an initiative to its children

A Team or Portfolio board's timeline SHALL list its initiatives on their own rows and SHALL offer an expand control when an initiative has descendants. It SHALL start with children folded away; expanding SHALL show dated descendants — nested initiatives and cards — on indented rows with guides, and collapsing SHALL hide them again. Opening a child row SHALL open its item panel, where its dates can be changed.

#### Scenario: A Team board's timeline

- **WHEN** a person opens a Team board's timeline
- **THEN** each scheduled initiative keeps its own row
- **AND** its descendants are folded away until it is expanded

#### Scenario: Expanding an initiative

- **WHEN** a person expands an initiative with dated child cards
- **THEN** the child cards appear on indented rows beneath it with their dates
- **AND** opening a child row opens its panel, where its dates can be adjusted

#### Scenario: Collapsing an initiative

- **WHEN** a person collapses the initiative
- **THEN** its child rows disappear
- **AND** the initiative's own row and bar remain
