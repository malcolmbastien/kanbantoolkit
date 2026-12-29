## MODIFIED Requirements

### Requirement: A tag may carry an icon beside its name

A tag SHALL be a name and a colour, and MAY carry one icon from the curated set. When set, it SHALL
stand beside the tag's name in the tag's colour wherever read beside its colour; when absent or
unknown, nothing SHALL be drawn or reserved in its place, including drawer summary and field chips
and search tags. It SHALL NOT affect filtering, status, rollup or metrics.

#### Scenario: A shield beside security

- **WHEN** the *security* tag carries the shield icon
- **THEN** a card wearing it shows the shield beside **security** in the tag's colour
- **AND** the tag picker offers it with the same shield beside its name

#### Scenario: No icon, the reading as before

- **WHEN** a tag carries no icon
- **THEN** its chips, picker rows and filter rows read exactly as they did before
- **AND** no blank slot is reserved before its name in drawer chips, summary tags or search results

#### Scenario: The icon is chosen where tags are

- **WHEN** a person opens a tag's combined appearance trigger in Board settings, on the Tags tab
- **THEN** the popup offers the colour presets and No icon plus each curated glyph
- **AND** choosing one stands beside the tag's name in the settings list itself
