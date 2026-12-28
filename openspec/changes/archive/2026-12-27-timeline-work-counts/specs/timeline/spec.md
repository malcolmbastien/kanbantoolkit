## MODIFIED Requirements

### Requirement: A swimlane shows all dated descendants, including cards

A Program board's swimlane SHALL include every non-archived descendant of its top-level initiative
that has a target start date, a target end date, or a due date, whether the descendant is an
initiative or a card. Descendants from other boards SHALL be included. An item SHALL NOT appear in
more than one swimlane.

#### Scenario: A team card below a nested initiative

- **WHEN** a card on a linked team board is a descendant of an initiative in the swimlane
- **THEN** the card appears on its own row beneath that initiative
- **AND** its board is named in the row

#### Scenario: An archived descendant

- **WHEN** a descendant is archived
- **THEN** it is absent from the swimlane
- **AND** its absence is counted on the swimlane heading as archived

### Requirement: Undated work is counted, never placed

A descendant with neither a target date nor a due date SHALL NOT be given a position on the axis.
A top-level swimlane SHALL name how many descendants are dated, how many are undated, and how many
are archived; while collapsed it SHALL name hidden dated rows instead of dated rows. A top-level
initiative with no dated work anywhere below it SHALL appear in the unscheduled tray.

#### Scenario: A swimlane with undated descendants

- **WHEN** a top-level initiative has two dated children and one child with neither a target date nor a due date
- **THEN** the two dated children have rows
- **AND** the swimlane says that one item has no dates

#### Scenario: A swimlane with undated and archived descendants

- **WHEN** a top-level initiative has one dated child, one undated child and one archived child
- **THEN** only the dated child has a row
- **AND** the heading says one dated, one undated and one archived

#### Scenario: A collapsed swimlane

- **WHEN** the person folds that swimlane
- **THEN** the heading says one hidden instead of one dated
- **AND** the undated and archived counts remain

#### Scenario: A wholly undated top-level initiative

- **WHEN** neither a top-level initiative nor any of its descendants has a target date or a due date
- **THEN** the top-level initiative appears in the unscheduled tray
- **AND** it is not drawn as a swimlane on the axis

### Requirement: The frozen column names the item it heads

The frozen column SHALL name an item's title, status, target window or due date, and progress for
an initiative only. A row SHALL name its board only when different from the board being read; a
card SHALL also name its type. A top-level swimlane SHALL name its dated, undated and archived
descendant counts, leaving a non-derived child range in the tooltip. The heading SHALL sit left of
its descendants.

#### Scenario: A top-level swimlane heading

- **WHEN** a person reads a top-level initiative's heading on its own board
- **THEN** its status, dates, progress and dated, undated and archived counts are visible
- **AND** it does not repeat the board being read
- **AND** the heading's name begins to the left of its first child's name

#### Scenario: A card row

- **WHEN** a person reads a card below an initiative
- **THEN** its type is visible and it shows no percentage
- **AND** its due date is visible when it has one
- **AND** its board is named only when the card lives on another board
