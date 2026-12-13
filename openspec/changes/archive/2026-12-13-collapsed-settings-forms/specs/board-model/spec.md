## ADDED Requirements

### Requirement: Card types and initiative kinds are created from behind their buttons

Board settings' Cards tab SHALL NOT show the new-card-type or new-initiative-kind form until its **New card type** or **New initiative kind** button is pressed. Opening a form SHALL focus its name field. Creating the type or kind, or cancelling, SHALL close the form again. Enter in the name field SHALL create; Escape SHALL cancel.

#### Scenario: The tab at rest

- **WHEN** a person opens Board settings on the Cards tab
- **THEN** the existing types and kinds are listed
- **AND** neither creation form is shown, only the two buttons that open them

#### Scenario: Creating a type

- **WHEN** a person presses **New card type**, names the type and confirms
- **THEN** the type exists, the form closes, and the new type stands in the list

### Requirement: A type's icon is picked from a popover, like its colour

The icon choice for a card type SHALL sit behind a trigger showing the current choice, opening a panel that offers no icon and each curated glyph. Choosing SHALL close the panel. A press outside it, or Escape, SHALL close it without closing Board settings, and focus SHALL return to the trigger.

#### Scenario: Picking a glyph

- **WHEN** a person opens the icon trigger for a type and chooses a glyph
- **THEN** the panel closes and the trigger shows that glyph

#### Scenario: Leaving the panel alone

- **WHEN** a person presses Escape with the icon panel open
- **THEN** the panel closes, the settings dialog stays open, and the trigger holds focus
