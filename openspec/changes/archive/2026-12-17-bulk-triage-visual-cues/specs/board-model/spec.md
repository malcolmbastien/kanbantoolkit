## ADDED Requirements

### Requirement: Bulk triage choices carry their visual cues

The multi-select bar's Type, Priority, Tags and Target-date controls SHALL carry the same icons,
colours or badges as the cards: type colour and icon, priority chevron and tone badge, tag colour
and icon, and calendar cues for target dates. Type, Priority and Tags menus SHALL open above the
bottom bar when there is more room above, summarise a shared value on the trigger, and close on
Escape without clearing the selection.

#### Scenario: Reading the bulk triage menu

- **WHEN** a person opens Priority or Tags in the bulk bar
- **THEN** each option shows its priority chevron/tone or tag colour/icon
- **AND** choosing one updates the trigger with the shared value

#### Scenario: Closing a bulk menu

- **WHEN** a person presses Escape with a bulk triage menu open
- **THEN** the menu closes and the card selection stays active

#### Scenario: The handheld selection sheet

- **WHEN** the actions sheet opens on a handheld screen
- **THEN** the triage controls keep their cues and fit the sheet
