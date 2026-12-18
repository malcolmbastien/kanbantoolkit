## ADDED Requirements

### Requirement: Vocabulary colours choose from the named preset palette

Workflow marks, card types, initiative kinds and tags SHALL choose their colour from one shared
picker of eighteen named presets: Sky, Violet, Rose, Amber, Emerald, Slate, Indigo, Teal, Pink,
Lime, Orange, Cyan, Red, Yellow, Green, Blue, Purple and Fuchsia. Each swatch SHALL carry its
name for assistive technology. A new entry SHALL start from the first preset the vocabulary is not
using. Choosing a preset SHALL change only that mark or label colour.

#### Scenario: A workflow header picks a new preset

- **WHEN** a person opens the colour picker for a workflow header in Edit layout
- **THEN** the picker offers all eighteen named swatches, including Red, Blue and Purple
- **AND** choosing Blue updates the workflow mark and saves with the design

#### Scenario: Card types, kinds and tags share the picker

- **WHEN** a person opens a colour picker for a card type, an initiative kind or a tag
- **THEN** the same eighteen named swatches are offered
- **AND** the chosen colour applies where that vocabulary entry is read

#### Scenario: A new entry starts from an unused preset

- **WHEN** the vocabulary uses some presets and a new type or kind is started
- **THEN** its opening colour is the first unused preset, or a fresh hue once all eighteen are used
