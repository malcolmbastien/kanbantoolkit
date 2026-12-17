## ADDED Requirements

### Requirement: Descriptions tag teammates and reference cards inline

A card description SHALL let a person tag a teammate from an `@` picker and reference another
card from a `#` picker. Each choice SHALL insert an inline chip backed by the target’s stable id
and show the target’s current name or title after a rename. A card chip SHALL open its card; a
deleted target SHALL show its saved label, and an archived target SHALL stay readable.

#### Scenario: Tagging a teammate in a description

- **WHEN** a person types `@` in a card description and chooses a teammate
- **THEN** an inline chip with that teammate’s current name is inserted
- **AND** reopening the card shows the chip again

#### Scenario: Referencing a card from a description

- **WHEN** a person types `#` in a card description and chooses another card
- **THEN** an inline chip shows that card’s title with a `#`
- **AND** clicking the chip opens the referenced card, including from another board

#### Scenario: Renaming or deleting the target

- **WHEN** a referenced card is renamed
- **THEN** the chip shows its new title without editing the description
- **AND** when the target is deleted the chip falls back to the saved label

#### Scenario: The heading shortcut still works

- **WHEN** a person starts a line with `# `
- **THEN** the line becomes a heading rather than opening the card picker

### Requirement: Card references appear in Card mentions

A card’s Relationships face SHALL show **Card mentions** with **Mentions** for cards referenced by
its description and **Mentioned by** for cards whose descriptions reference it. Backlinks SHALL name
the source card, show the matching sentence as context, open the source card, and resolve from the
descriptions themselves without copied link records. References SHALL NOT affect status, rollup,
dependencies, WIP, blocking or flow metrics.

#### Scenario: A reference is read from both cards

- **WHEN** one card’s description references another card with `#`
- **THEN** the source card’s Mentions lists the target
- **AND** the target card’s Mentioned by lists the source card with the sentence as context

#### Scenario: Removing the reference removes the backlink

- **WHEN** the reference is removed from the description
- **THEN** neither card lists the reference

### Requirement: Description teammate tags appear in My work

A teammate tagged with `@` in a card description SHALL appear under **Mentions** in their **My
work** with the description as its source. Opening that row SHALL open the card on Overview;
dismissing it SHALL hide it for that person in that browser without editing the description.
Comment mentions SHALL keep their existing behaviour.

#### Scenario: A description tag reaches My work

- **WHEN** a card description tags a teammate
- **THEN** that person’s My work lists the card under Mentions as a description mention
- **AND** clicking it opens the card’s Overview rather than Comments
