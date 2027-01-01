## ADDED Requirements

### Requirement: Title and description edits offer a clear finish control

While the drawer's title or description field is focused, it SHALL offer a **Done** control that
ends the edit and leaves the field unfocused; the value keeps saving live and its single history
entry is written when the edit ends. Enter SHALL finish the single-line title and Ctrl/Cmd+Enter
SHALL finish the description without inserting a new line.

#### Scenario: Finishing the title

- **WHEN** a person edits the title and clicks **Done** or presses Enter
- **THEN** the title edit finishes, the field loses focus, and the control disappears
- **AND** the new title remains on the card

#### Scenario: Finishing the description

- **WHEN** a person edits the description and clicks **Done** or presses Ctrl/Cmd+Enter
- **THEN** the description edit finishes, the editor loses focus, and the control disappears
- **AND** the saved description reopens with the added text
