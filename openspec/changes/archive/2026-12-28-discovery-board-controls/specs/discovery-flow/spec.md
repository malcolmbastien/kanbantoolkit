## ADDED Requirements

### Requirement: Discovery offers the board's reading controls

The Discovery view SHALL offer the same sub-nav controls as Delivery: level of detail,
**Connections**, **Activity**, **Filters**, **Edit layout** and **Board settings**, with the same
permissions, responsive toolbar, handheld Board actions sheet and edit-mode rules. Filters SHALL
narrow the discovery options and count them; Activity SHALL read the board stream; Connections
SHALL draw hierarchy and dependency strings over rendered discovery options.

#### Scenario: Reading discovery controls

- **WHEN** a person opens a board's Discovery view
- **THEN** the sub-nav offers detail, Connections, Activity, Filters, Edit layout and Board settings
- **AND** a filter narrows the discovery options and the closed-filter notice counts options
- **AND** Connections draws the board's hierarchy and dependency strings over discovery cards
