## ADDED Requirements

### Requirement: A drawer chip is removed only by its remove control

Inside the card drawer's **Tags** and **People** fields, removing a tag or a person SHALL happen
only when that entry's remove control is pressed. Pressing the entry's name, icon or background
SHALL NOT remove it, and the field wrapper SHALL NOT forward the press to another control.

#### Scenario: Pressing a tag chip's words

- **WHEN** a person opens a card carrying a tag and presses the tag's name inside the drawer's **Tags** field
- **THEN** the tag stays on the card
- **AND** pressing that tag's remove control removes it

#### Scenario: Pressing a person chip's words

- **WHEN** a person opens a card carrying an assignee and presses the assignee's name inside the drawer's **People** field
- **THEN** the assignee stays on the card
- **AND** pressing that person's remove control removes them
