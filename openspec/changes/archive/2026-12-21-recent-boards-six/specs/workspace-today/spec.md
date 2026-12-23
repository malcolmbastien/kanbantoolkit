## MODIFIED Requirements

### Requirement: Recent boards lead Today

Today SHALL show its **Recent boards** panel above **My work**, directly under the Today header, so
busier sections cannot push it off-screen. The panel SHALL list at most six recent boards, newest
first, and SHALL NOT draw a count beside the heading or a “more recent” row for additional stored
visits. It SHALL keep its open action and empty-state explanation, with entries laid out compactly
across the available width.

#### Scenario: Recent boards comes first

- **WHEN** a person opens Today with recent boards recorded in this browser
- **THEN** the Recent boards heading sits above the My work heading
- **AND** choosing a recent board opens that board

#### Scenario: More than six recent boards

- **WHEN** a person has more than six valid recent boards recorded in this browser
- **THEN** Recent boards lists only the six newest
- **AND** no count pill beside Recent boards and no “more recent” row are drawn
