## ADDED Requirements

### Requirement: An initiative kind may carry an icon beside its name

An initiative kind SHALL carry an optional icon from the curated set, chosen and cleared beside
its colour in Board settings' Initiatives tab (existing rows and the creation form) and carried by
templates. Wherever a kind is shown with a colour mark — its card header strip, boundary identity,
drawer Kind picker, card-menu Kind lists and template list — the icon SHALL draw in the kind's
colour in place of the colour dot; absent or unknown draws the dot. The icon derives nothing.

#### Scenario: Choosing a kind icon in Board settings

- **WHEN** a person picks an icon for an initiative kind in Board settings' Initiatives tab and closes it
- **THEN** the kind trigger shows that icon in the kind's colour
- **AND** the kind header strip on every initiative that wears the kind shows the same icon in the kind's icon tone
- **AND** the drawer Kind picker and card-menu Kind lists show the icon in place of the colour dot

#### Scenario: Creating a kind with an icon

- **WHEN** a person opens New initiative kind, picks an icon and creates the kind
- **THEN** the new kind row shows the chosen icon
- **AND** the icon is saved with the kind

#### Scenario: Clearing a kind icon

- **WHEN** a person clears an initiative kind's icon to None
- **THEN** its card header strip draws no kind icon and its mark falls back to the colour dot
- **AND** a kind with no icon keeps its colour dot wherever it is listed

#### Scenario: A kind icon survives a round trip

- **WHEN** a board with a kind icon is reloaded, saved as a template and copied into a new board
- **THEN** the icon is still carried by the kind and drawn on the new board's initiative cards
