## ADDED Requirements

### Requirement: Relationships uses badges instead of decorative dots

The **Relationships** tab SHALL NOT draw leading decorative dots on objective-chain rows,
**Breaks down into** child rows or dependency/mention rows. **Breaks down into** SHALL be one
flat list of direct children in stage order without stage sub-sections, and every child row
SHALL show its issue-type badge and a current-status badge. Dependency and mention rows SHALL
keep their status badge.

#### Scenario: The direct children list

- **WHEN** a person opens Relationships for an initiative with direct children
- **THEN** the children form one flat list in stage order with no stage sub-sections
- **AND** each row shows its type badge and current-status badge
- **AND** no leading dot is drawn on the row

#### Scenario: The objective chain and dependency rows

- **WHEN** a person reads the Rolls up to chain or a dependency row
- **THEN** no leading dot is drawn
- **AND** dependency rows keep their status badge
