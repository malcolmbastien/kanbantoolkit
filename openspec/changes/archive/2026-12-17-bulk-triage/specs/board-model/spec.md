## ADDED Requirements

### Requirement: The multi-select bar triages priority, tags and target dates

The bulk bar SHALL set or clear priority, add a tag defined on the board or clear every tag, and
set or clear target start and end dates for every selected item. It SHALL ignore a tag from another
board, avoid duplicate tags, and leave status, rollup, WIP, dependencies and metrics unchanged.

#### Scenario: Triaging a selection

- **WHEN** a person selects two cards and sets High priority, a board tag and target dates in the bulk bar
- **THEN** both cards carry High priority, that tag and those dates
- **AND** their status, rollup and WIP are unchanged

#### Scenario: A tag from another board

- **WHEN** the bulk action is given a tag id the current board does not define
- **THEN** no item changes

#### Scenario: Clearing triage fields

- **WHEN** a person clears priority, tags or a target date on a selection
- **THEN** the field is absent on every selected item
