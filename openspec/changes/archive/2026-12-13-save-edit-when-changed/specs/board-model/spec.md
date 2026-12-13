## ADDED Requirements

### Requirement: Save is offered only once the design has changed

While Edit layout is open, **Save** SHALL be disabled for as long as the design on screen matches the board as it was when Edit layout was entered, and SHALL become enabled as soon as it differs. Undoing every change SHALL disable it again. **Cancel** SHALL remain available throughout and SHALL exit edit mode, restoring the board as it was.

#### Scenario: Entering Edit layout afresh

- **WHEN** a person opens Edit layout and changes nothing
- **THEN** **Save** is disabled
- **AND** **Cancel** is the way out

#### Scenario: The first real change

- **WHEN** a person splits, renames, adds, moves or removes a lane
- **THEN** **Save** becomes enabled
- **AND** pressing it keeps the design and exits edit mode

#### Scenario: Changed, then changed back

- **WHEN** a person renames a lane and then renames it back to its original name
- **THEN** **Save** is disabled again
