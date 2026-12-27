## MODIFIED Requirements

### Requirement: Named warning items are links

A quoted item title in a warning's reason SHALL be an inline control that opens that item, in the
item drawer's card warnings, expanded initiative warnings and parent warnings. Named card and
initiative titles SHALL use curly quotation marks wherever they are linked in a warning, including
a parent warning's named initiative. Unnamed reasons SHALL remain plain text.

#### Scenario: Opening a named blocker

- **WHEN** a card's waiting warning reads `Waits on “Lakehouse ingest pipeline” — not done yet`
- **THEN** the quoted title is a control
- **AND** activating it opens Lakehouse ingest pipeline in the item panel

#### Scenario: A named item in an initiative warning

- **WHEN** an initiative warning reason names one card below and its blocker
- **THEN** both quoted titles open their items

#### Scenario: A parent warning names its initiative

- **WHEN** a card shows a finding from its parent initiative
- **THEN** the parent title is quoted and opens that initiative
