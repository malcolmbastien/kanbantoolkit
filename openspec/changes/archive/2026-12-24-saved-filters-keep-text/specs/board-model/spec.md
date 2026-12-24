## ADDED Requirements

### Requirement: Saved filters keep the current text filter

A saved filter SHALL store the current text filter alongside its property filters: the Text field
in the Card filters drawer and the Search query in the board Search view. A text-only filter SHALL
be savable. Applying a saved set in Search SHALL restore its stored text into the Search box, or
clear the box when it has none, and the drawer SHALL restore its Text field.

#### Scenario: Saving from Search

- **WHEN** a person types a Search query and saves the current filters
- **THEN** the saved set keeps both the query text and the chosen property filters

#### Scenario: Applying a saved text filter

- **WHEN** a person applies that saved filter from the Search view
- **THEN** the Search box shows the saved text again and the matching results narrow
- **AND** the saved filter appears in the drawer and restores its Text field when applied there

#### Scenario: Saving only text

- **WHEN** a Search query or Text field has words but no property filter is chosen
- **THEN** Save current filters is enabled and the text alone is saved
