## ADDED Requirements

### Requirement: Discovery options are organized by type and tags, not dependencies

Discovery options SHALL NOT have dependency links in either direction. They MAY carry a card type,
None, and tags; those labels remain the way options are organized before commitment. A discovery
option committed into delivery starts with no dependency links from its time in discovery.

#### Scenario: Organizing options

- **WHEN** a person sets an option's type or adds a tag in discovery
- **THEN** the label is saved as usual
- **AND** no dependency control is offered on the option

## MODIFIED Requirements

### Requirement: Discovery offers the board's reading controls

The Discovery view SHALL offer the same sub-nav controls as Delivery with the same permissions,
responsive toolbar, handheld Board actions sheet and edit-mode rules. Filters SHALL narrow and
count discovery options; Activity SHALL read the board stream; Connections SHALL draw only
hierarchy strings over rendered discovery options.

#### Scenario: Reading discovery controls

- **WHEN** a person opens a board's Discovery view
- **THEN** the sub-nav offers detail, Connections, Activity, Filters, Edit layout and Board settings
- **AND** a filter narrows the discovery options and the closed-filter notice counts options
- **AND** Connections draws the board's hierarchy strings over discovery cards and no dependency strings

#### Scenario: Handheld discovery controls

- **WHEN** the same view is opened on a handheld screen
- **THEN** detail and Filters sit in its bar and Connections and Activity sit in its Board actions sheet
