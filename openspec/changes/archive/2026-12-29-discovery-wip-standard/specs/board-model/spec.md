## REMOVED Requirements

### Requirement: The lane info glyph is easy to spot

## ADDED Requirements

### Requirement: The lane info glyph stays easy to spot

Every lane's info control SHALL draw a 15px glyph at 2.25 stroke in a 24px hit target. It SHALL use its stage's offset ink — slate for Ideas/Backlog, yellow for Explore, fuchsia for Ready to commit, blue for Committed/Not Started, orange for In Progress and emerald for Done — including nested cells. An over-limit header in Discovery or Delivery shows it white, and a collapsed header uses slate. It SHALL show policy and exit criteria without changing work readings.

#### Scenario: An over-limit lane

- **WHEN** a Delivery lane is over its WIP limit and carries a policy or exit criteria
- **THEN** its info glyph is 15px and full white on the rose header
- **AND** its hit target is still at least 24px square

#### Scenario: An over-limit discovery lane

- **WHEN** a Discovery lane is over its WIP limit and carries a policy or exit criteria
- **THEN** its info glyph is 15px and full white on the rose header
- **AND** its hit target is still at least 24px square

#### Scenario: An ordinary lane

- **WHEN** any lane header shows its info control
- **THEN** the glyph is 15px with the same 2.25 stroke

#### Scenario: A stage-tinted lane

- **WHEN** info controls appear on Backlog, Ideas, Explore, Ready to commit, Committed, In Progress and Done columns
- **THEN** each icon takes its stage's offset ink — slate, yellow, fuchsia, blue, orange and emerald
- **AND** a nested cell in a stage uses the same offset ink as its stage

## MODIFIED Requirements

### Requirement: Stage columns use six distinct colour families

The six top-level stage columns SHALL use distinct colour families: Ideas Slate, Explore Yellow, Ready to commit Fuchsia, Committed Blue, In Progress Orange and Done Emerald; Backlog aliases Ideas and Not Started aliases Committed. Every stage surface and mark SHALL read the same family in light and dark. Rose stays Blocked / WIP breach in both flows and amber warnings. Names, dashed Discovery solid Delivery frames and queue-gate cues SHALL keep identity from relying on colour alone.

#### Scenario: The six stage columns

- **WHEN** a team board shows its Discovery and Delivery columns
- **THEN** Ideas, Explore, Ready to commit, Committed, In Progress and Done use six different colour families in the light theme
- **AND** the dark theme preserves each stage's hue and contrast

#### Scenario: Stage marks agree

- **WHEN** a stage appears on a column, a stage chip, a pip, a progress bar and the Timeline legend
- **THEN** each mark uses the same stage family as its column

#### Scenario: A status signal is not a stage hue

- **WHEN** a card is blocked or a column is over its WIP limit
- **THEN** its status treatment uses the reserved rose language and does not repaint the stage family
