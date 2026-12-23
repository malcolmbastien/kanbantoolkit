## MODIFIED Requirements

### Requirement: Relationships uses badges instead of decorative dots

The **Relationships** tab SHALL NOT draw leading decorative dots on objective-chain rows,
**Breaks down into** child rows or dependency/mention rows. **Breaks down into** SHALL be one
flat list of direct children in stage order without stage sub-sections. Every child row SHALL put
its title above its issue type and kind, matching the chain and objective rows, and SHALL show a
current-status badge at the right. Dependency and mention rows SHALL keep their status badge.

#### Scenario: The direct children list

- **WHEN** a person opens Relationships for an initiative with direct children
- **THEN** the children form one flat list in stage order with no stage sub-sections
- **AND** each row puts its title above its issue type and kind
- **AND** each row shows its current-status badge at the right
- **AND** no leading dot is drawn on the row

#### Scenario: The objective chain and dependency rows

- **WHEN** a person reads the Rolls up to chain or a dependency row
- **THEN** no leading dot is drawn
- **AND** dependency rows keep their status badge
