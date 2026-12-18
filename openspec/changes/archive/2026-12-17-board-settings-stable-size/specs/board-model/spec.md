## MODIFIED Requirements

### Requirement: Card types and initiative kinds are created from behind their buttons

Board settings' **Cards** tab SHALL NOT show the new-card-type form until **New card type** is pressed, its **Initiatives** tab SHALL NOT show the new-initiative-kind form until **New initiative kind** is pressed, and its **Tags** tab SHALL NOT show the new-tag form until **New tag** is pressed. Opening a form SHALL focus its name field. Creating the type, kind or tag, or cancelling, SHALL close the form again. Enter in the name field SHALL create; Escape SHALL cancel.

#### Scenario: The tab at rest

- **WHEN** a person opens Board settings on the Cards or Initiatives tab
- **THEN** Cards lists the card types and Initiatives lists the kinds
- **AND** neither creation form is shown, only its button

#### Scenario: Creating a type

- **WHEN** a person presses **New card type**, names the type and confirms
- **THEN** the type exists, the form closes, and the new type stands in the list

#### Scenario: Creating a kind

- **WHEN** a person presses **New initiative kind**, names the kind and confirms
- **THEN** the kind exists, the form closes, and the new kind stands in the list

#### Scenario: Creating a tag

- **WHEN** a person presses **New tag**, names the tag and confirms
- **THEN** the tag exists, the form closes, and the new tag stands in the list

## ADDED Requirements

### Requirement: Board settings keeps one size and separates Cards from Initiatives

The Board settings dialog SHALL keep the same width and height on every tab, capped by the viewport, with content scrolling inside rather than resizing the window. Team and program boards SHALL offer **General**, **Cards**, **Initiatives** and **Tags**, plus **Boards** when aggregating; a portfolio SHALL offer only **General** and **Boards**. **Cards** SHALL hold card types and the default card type; **Initiatives** SHALL hold the board's initiative kinds and their creation form.

#### Scenario: Switching tabs keeps the window still

- **WHEN** a person switches Board settings between General, Cards, Initiatives and Tags
- **THEN** the dialog’s width, height and position are unchanged

#### Scenario: Cards and Initiatives are separate sections

- **WHEN** a person opens the Cards tab
- **THEN** it lists card types and the default card type only
- **AND** the initiative kinds and **New initiative kind** are on the Initiatives tab

#### Scenario: A portfolio keeps its two tabs

- **WHEN** a person opens Board settings on a portfolio
- **THEN** only General and Boards are offered
