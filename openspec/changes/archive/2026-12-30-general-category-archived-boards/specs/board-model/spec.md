## MODIFIED Requirements

### Requirement: Board categories and labels are workspace vocabulary

Workspace vocabulary SHALL carry ordered BoardCategory (id, name) and BoardLabel (id, name, color)
lists, including built-in General (general) first, which SHALL never be renamed or deleted and
which no other category SHALL shadow. Each board SHALL carry one live category and deduped label
ids. Missing or unknown categories SHALL read as General; unknown labels SHALL be ignored. Deleting
another category moves its boards to General; deleting a label removes it from boards.

#### Scenario: Assigning and deleting

- **WHEN** a board is placed in Engineering and two labels, then Engineering is deleted
- **THEN** the board reads as General while both labels remain
- **WHEN** one of those labels is deleted
- **THEN** the board no longer carries it and its other label remains

#### Scenario: General cannot be removed

- **WHEN** a person or document tries to rename or delete General, or omits General from the vocabulary
- **THEN** the rename or delete is refused and a vocabulary document without General is rejected

#### Scenario: Old state, export and import

- **WHEN** a workspace saved before General is loaded, exported or imported
- **THEN** General exists first and every board has a live category assignment under General where none existed
- **AND** current workspaces round-trip General and every board assignment

#### Scenario: Stale references

- **WHEN** a board names a category or label that no longer exists
- **THEN** the category reads as General and the unknown label is ignored rather than breaking the board

## ADDED Requirements

### Requirement: Archived boards are fully read-only

An archived board SHALL remain readable and live under its category's archived-board view. While
archived, its properties, settings, flows, lanes, placements, cards, comments, attachments,
relationships and objective editing SHALL be read-only: the interface SHALL not offer edits, the
store SHALL refuse them and the server SHALL refuse them with `409 board_archived`. Unarchiving
SHALL be the only write and MAY restore editing, but SHALL NOT bundle other changes.

#### Scenario: Editing an archived board

- **WHEN** a person opens an archived board from its category's archived view
- **THEN** the board shows an archived, read-only state with an Unarchive action
- **AND** create, edit-layout, board settings, resize/drag, card menu and card/drawer edits are not offered
- **AND** a direct store or server attempt to rename, redesign, add or move a card, or change its settings is refused

#### Scenario: Editing a card inside an archived board

- **WHEN** a person opens a card placed on an archived board
- **THEN** the drawer is read-only and explains the board is archived
- **AND** content edits, comments, checklist and criteria changes, moves, archiving/deleting, attachments and relationship changes are refused

#### Scenario: Unarchiving restores editing

- **WHEN** a person with board management permission unarchives the board
- **THEN** it returns to its category's live list and its settings, design and cards become editable again
- **AND** an unarchive request that also changes other board properties, flows, lanes or placements is refused
