## MODIFIED Requirements

### Requirement: A board offers Discovery, Delivery and End-to-end views

A Team or Program board SHALL offer a **Discovery** working view and the existing **Delivery** board view in its top bar and phone view controls. In the wide top bar, Discovery and Delivery SHALL sit together as one segmented toggle labelled **Primary board views** before the **Views** menu; Discovery SHALL use a lightbulb glyph and Delivery a rocket. Those controls SHALL NOT list an **End-to-end** view; an explicit `view=end-to-end` link SHALL still open the read-only composition.

#### Scenario: Switching views

- **WHEN** a person opens Discovery and then switches to Delivery
- **THEN** each view shows only the matching part of this board
- **AND** the URL and reload keep the selected view

#### Scenario: Primary board view toggle

- **WHEN** a Team or Program board is read in the wide top bar
- **THEN** Discovery and Delivery sit adjacent inside one segmented group labelled Primary board views, ahead of the Views menu
- **AND** the Views menu holds Dashboard, Timeline, Planning, Flow, Work map, Archive and Search
- **AND** Discovery shows the lightbulb icon and Delivery the rocket icon
- **AND** each segment keeps its own pressed state and accessible button name
- **AND** a portfolio board, which has neither view, shows no toggle

#### Scenario: Discovery works like a board flow

- **WHEN** a person creates, moves, splits or edits an option in Discovery
- **THEN** its cells, WIP limits, exit criteria, policy and card details behave as on the board's other flows

#### Scenario: Phone access

- **WHEN** a person opens the board on a phone
- **THEN** Discovery and Delivery are reachable from the board's view controls without page overflow
- **AND** End-to-end is not offered there

#### Scenario: End-to-end is unlisted

- **WHEN** a person reads a Team or Program board's top bar or phone view controls
- **THEN** no End-to-end view button is shown
- **AND** an explicit `view=end-to-end` link still opens the read-only End-to-end view
