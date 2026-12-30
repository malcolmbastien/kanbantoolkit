## ADDED Requirements

### Requirement: The Home filter row and rail stay readable and Archived toggles back

Workspace Home's board-type filter row buttons (**All**, **Team**, **Program**, **Portfolio**,
**Archived**) SHALL use body-size labels. The **Archived** button SHALL always display the
archived-board count and, while archived boards are shown, SHALL become a **Back to <selection or
boards>** button that returns to the live selection. The desktop rail SHALL give category and label
names room to display in full, exposing any genuinely longer name as a tooltip.

#### Scenario: The Archived button counts and transforms

- **WHEN** a person opens Workspace Home and archives a board
- **THEN** the Archived button shows a counter including zero before and the new count after
- **AND** pressing it while archived changes its label to Back to Engineering or Back to boards
- **AND** pressing that Back to button returns to the live selection

#### Scenario: Filter row readability

- **WHEN** a person reads the All, Team, Program, Portfolio and Archived buttons
- **THEN** each uses the body text size rather than the micro size
- **AND** Archived is on the same row at the right of the type filters

#### Scenario: Rail names are readable

- **WHEN** the rail shows workspace categories and labels on a desktop width
- **THEN** ordinary names such as Engineering, Customer Success, Finance & Operations, Customer-facing and Q4 planning are not clipped
