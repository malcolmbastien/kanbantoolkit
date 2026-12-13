## MODIFIED Requirements

### Requirement: Card types and initiative kinds are created from behind their buttons

Board settings' Cards tab SHALL NOT show the new-card-type or new-initiative-kind form until its **New card type** or **New initiative kind** button is pressed, and the Tags tab SHALL NOT show the new-tag form until its **New tag** button is pressed. Opening a form SHALL focus its name field. Creating the type, kind or tag, or cancelling, SHALL close the form again. Enter in the name field SHALL create; Escape SHALL cancel.

#### Scenario: The tab at rest

- **WHEN** a person opens Board settings on the Cards tab
- **THEN** the existing types and kinds are listed
- **AND** neither creation form is shown, only the two buttons that open them

#### Scenario: Creating a type

- **WHEN** a person presses **New card type**, names the type and confirms
- **THEN** the type exists, the form closes, and the new type stands in the list

#### Scenario: Creating a tag

- **WHEN** a person presses **New tag**, names the tag and confirms
- **THEN** the tag exists, the form closes, and the new tag stands in the list
