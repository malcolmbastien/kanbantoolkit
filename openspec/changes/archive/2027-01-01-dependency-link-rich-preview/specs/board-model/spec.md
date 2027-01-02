## ADDED Requirements

### Requirement: Full-card dependency rows show a rich linked-card preview

At Full detail, hovering a **Links (N)** dependency row SHALL show a rich preview of the linked
card instead of a native tooltip. The row SHALL keep no `title` attribute. The preview SHALL close
on pointer leave, scroll or resize, and the row SHALL still open the linked item without opening
the source card.

#### Scenario: Hovering a dependency row

- **WHEN** a person hovers a dependency row on a Full card face
- **THEN** the preview names the linked card's title, blocked reason when present, priority, type or
  category, people, deadline, tags, status, board and column
- **AND** no native tooltip appears
- **AND** moving the pointer off the row closes the preview

#### Scenario: A dependency row stays a way in

- **WHEN** a person presses a dependency row after reading its preview
- **THEN** the linked item opens in the side drawer on the current board
- **AND** the source card does not open
