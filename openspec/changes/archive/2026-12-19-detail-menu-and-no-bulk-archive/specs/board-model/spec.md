## ADDED Requirements

### Requirement: The compact Detail button opens an anchored menu on wide windows

When the secondary bar shows the compact **Detail** button on a wide window, pressing it SHALL open
a small menu anchored to the button with the four levels, their hints and a tick on the current
level. It SHALL NOT render as a full-width phone sheet. Choosing a level SHALL change the reading
and close the menu. On a phone the **Detail** button SHALL keep opening the detail sheet.

#### Scenario: Opening Detail on a wide board

- **WHEN** a person presses the compact **Detail** button on a wide window
- **THEN** a small anchored menu opens beside the button, not a full-width sheet
- **AND** it lists Mini, Compact, Summary and Full with the current one ticked

#### Scenario: Choosing a level from the menu

- **WHEN** the person chooses Summary from that menu
- **THEN** the board is drawn at Summary and the button names Summary
- **AND** the menu closes

#### Scenario: A phone

- **WHEN** the person opens Detail on a phone
- **THEN** the detail sheet opens as before

### Requirement: There is no bulk Archive done action

A board SHALL NOT offer an **Archive done** button in its secondary bar or in its handheld Board
actions sheet. Finished work SHALL continue to file automatically after a week, and an item SHALL
still be archivable or discardable from its own menu.

#### Scenario: A wide board's secondary bar

- **WHEN** a person reads a board's secondary bar
- **THEN** there is no **Archive done** button

#### Scenario: A handheld Board actions sheet

- **WHEN** a person opens Board actions on a handheld screen
- **THEN** the sheet offers no Archive done row

#### Scenario: Finished work files automatically

- **WHEN** finished work is older than a week
- **THEN** it files automatically

#### Scenario: An item can still be filed from its menu

- **WHEN** a person archives or discards one item from its own menu
- **THEN** the item leaves the board
