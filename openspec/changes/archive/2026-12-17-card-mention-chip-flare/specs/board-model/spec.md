## MODIFIED Requirements

### Requirement: Descriptions tag teammates and reference cards inline

A description SHALL tag a teammate from an `@` picker and reference a card from a `#` picker. Each choice SHALL insert an inline chip backed by the target's stable id, showing its current name or title. A card chip SHALL draw a small card mark, the title and a badge for the target's current derived status, never storing status on the reference. It SHALL open its card; a deleted target keeps its saved label without a badge, and an archived target stays readable.

#### Scenario: Tagging a teammate in a description

- **WHEN** a person types `@` in a card description and chooses a teammate
- **THEN** an inline chip with that teammate’s current name is inserted
- **AND** reopening the card shows the chip again

#### Scenario: Referencing a card from a description

- **WHEN** a person types `#` in a card description and chooses another card
- **THEN** an inline chip shows a small card mark, that card’s title and a status badge for its current derived status
- **AND** clicking the chip opens the referenced card, including from another board

#### Scenario: Renaming or deleting the target

- **WHEN** a referenced card is renamed
- **THEN** the chip shows its new title and current status badge without editing the description
- **AND** when the target is deleted the chip falls back to the saved label and draws no status badge

#### Scenario: Status follows the referenced card

- **WHEN** the referenced card moves to another stage or its initiative rollup changes
- **THEN** the chip’s status badge shows the new current status
- **AND** no status is written into the description markdown

#### Scenario: The heading shortcut still works

- **WHEN** a person starts a line with `# `
- **THEN** the line becomes a heading rather than opening the card picker
