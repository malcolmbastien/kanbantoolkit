## ADDED Requirements

### Requirement: Plain CSV remembers headings and previews the cards

The plain CSV import SHALL recognise common spreadsheet headings, remember a person’s corrected
heading mapping in that browser, and preview the first cards as they will arrive — title, stage,
type, people, tags and due date — before anything is written. The preview SHALL say nothing is
written until Import, and Cancel SHALL change nothing.

#### Scenario: Common headings are recognised

- **WHEN** a plain CSV uses headings such as Card Name, Workflow Status and Assigned To
- **THEN** Title, Status and Assignee are mapped without hand correction

#### Scenario: A correction is remembered

- **WHEN** a person maps an unrecognised heading to Type, cancels and imports another file with the same heading
- **THEN** Type is mapped to that column again

#### Scenario: Preview before import

- **WHEN** a plain CSV has been parsed
- **THEN** the preview shows the first cards with their destination stage, type, people, tags and due date
- **AND** no board exists until Import is pressed
