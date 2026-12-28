## MODIFIED Requirements

### Requirement: Undated work is counted, dateable and never placed

Undated work SHALL NOT be given an axis position. A top-level swimlane SHALL count its dated,
undated and archived descendants (hidden dated rows when folded). The **Items with no dates** tray
SHALL list wholly undated roots and every undated descendant as compact cards naming issue type,
parent and status with a **Schedule** control, even while folded, with no helper paragraph. A
heading's undated count highlights its lane's items; selecting a card outlines only that card.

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
- **THEN** the top-level initiative appears in the Items with no dates tray
- **AND** it is not drawn as a swimlane on the axis

#### Scenario: Dating an undated descendant

- **WHEN** a person opens Schedule on an undated child in the Items with no dates tray and saves dates
- **THEN** the child receives those dates, leaves the tray and gains its row
- **AND** its swimlane heading's counts update

#### Scenario: Jumping to undated work

- **WHEN** a person activates the undated count on a swimlane heading
- **THEN** that lane's undated items in the tray are highlighted and the first scrolls into view
- **AND** its first Schedule control takes focus

#### Scenario: Reading and selecting an undated card

- **WHEN** a person reads an item in the Items with no dates tray
- **THEN** its issue type, parent and status are visible beside its title and Schedule action
- **AND** selecting that card outlines that card alone rather than the lane's link choice
