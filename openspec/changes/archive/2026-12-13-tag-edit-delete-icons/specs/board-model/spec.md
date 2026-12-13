## ADDED Requirements

### Requirement: A tag is edited like a card type, behind Save and Cancel

In Board settings, a tag's row SHALL display its colour, icon and name read-only, with an edit control. Pressing it SHALL swap in a single edit row — colour, icon, name — whose changes commit together on **Save** and are discarded on **Cancel**; until Save, the tag as read anywhere else SHALL NOT change. Escape in the name field SHALL cancel.

#### Scenario: Abandoning a rename

- **WHEN** a person opens a tag's edit row, renames it and cancels
- **THEN** the tag keeps its old name everywhere, cards included

#### Scenario: Saving colour, icon and name together

- **WHEN** a person recolours a tag, picks an icon and renames it, then saves
- **THEN** all three changes appear together on every card that wears the tag

### Requirement: An in-use tag can be deleted, with a warning

Deleting a tag that items still wear SHALL first warn, naming how many items wear it and saying the tag will be removed from all of them. Confirming SHALL delete the tag and remove it from every item that carried it. A tag nothing wears SHALL delete without the warning.

#### Scenario: Retiring a word in use

- **WHEN** a person deletes the *security* tag while three cards wear it, and confirms
- **THEN** the tag is gone from Board settings
- **AND** no card wears it any longer

#### Scenario: Not confirmed, nothing moves

- **WHEN** a person cancels that warning
- **THEN** the tag and every card wearing it are unchanged
