## ADDED Requirements

### Requirement: A tag may carry an icon beside its name

A tag SHALL be a name and a colour, and MAY carry one icon from the curated set. When set, it SHALL stand beside the tag's name in the tag's colour wherever the tag is read beside its colour; when absent or unknown, nothing SHALL be drawn in its place. It SHALL NOT affect filtering, status, rollup or metrics.

#### Scenario: A shield beside security

- **WHEN** the *security* tag carries the shield icon
- **THEN** a card wearing it shows the shield beside **security** in the tag's colour
- **AND** the tag picker offers it with the same shield beside its name

#### Scenario: No icon, the reading as before

- **WHEN** a tag carries no icon
- **THEN** its chips, picker rows and filter rows read exactly as they did before

#### Scenario: The icon is chosen where tags are

- **WHEN** a person opens a tag's icon trigger in Board settings, on the Tags tab
- **THEN** the same popover as a card type's offers no icon and each curated glyph
- **AND** choosing one stands beside the tag's name in the settings list itself
