## ADDED Requirements

### Requirement: Saving a filter asks for a name after Save is chosen

In the Card filters drawer and the board Search view's saved-filters list, the name field SHALL
NOT be drawn until **Save current filters** is pressed. Pressing it SHALL reveal the name field
with **Save** and **Cancel**. **Save** SHALL stay disabled until a name is entered and a filter is
active.

#### Scenario: Naming a saved filter

- **WHEN** a person with an active filter presses **Save current filters**
- **THEN** the Name these filters field, Save and Cancel appear, and the field takes focus

#### Scenario: Cancelling the name

- **WHEN** the person presses Cancel
- **THEN** the name clears and the field disappears without saving

#### Scenario: Nothing active to save

- **WHEN** no filter is active
- **THEN** Save current filters is disabled and no name field is shown
