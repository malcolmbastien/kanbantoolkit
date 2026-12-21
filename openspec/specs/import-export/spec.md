# import-export Specification

## Purpose

Defines bringing work in from another tool and taking a copy out, without changing what the copy
says.

## Requirements

### Requirement: An import creates a board in an empty workspace

An import SHALL accept a Trello export, a Jira CSV or a plain CSV, SHALL offer a mapping step before
writing, and SHALL create boards, flows, lanes and cards from the mapped input. It SHALL refuse an
import into a workspace that already has boards.

#### Scenario: A Trello board

- **WHEN** a Trello export is imported into a fresh workspace
- **THEN** its lists become lanes and its cards become cards
- **AND** the import is refused if the workspace already has a board

### Requirement: A workspace round-trips

Exporting a workspace SHALL write the workspace document the app stores, and importing it into a
fresh instance SHALL produce the same boards, cards, relationships and vocabulary. Text SHALL be
preserved, including descriptions and notes.

#### Scenario: Export then import

- **WHEN** a workspace is exported and imported into an empty instance
- **THEN** the boards, cards, placements and vocabulary match the export

### Requirement: A CSV export is faithful

A card's field SHALL be written exactly as stored: quotes, commas and line breaks are escaped for
CSV, and no value is prefixed or stripped for a spreadsheet's benefit. Archived cards SHALL be left
out of a board export.

#### Scenario: A title that looks like a formula

- **WHEN** a card title begins with `=`
- **THEN** the exported field is that title, quoted only if CSV requires it

### Requirement: A Kanbanize export converts to a workspace with a named report

The converter SHALL read a Kanbanize export folder and write a workspace file the server imports, plus a report naming every cut, dropped or replaced value by code and id. Values with no counterpart in this app — per-card colour, relative links, lane exit criteria and their ticks, lane queue/activity kinds — SHALL be reported as dropped, never silently lost or misfiled under another meaning.

#### Scenario: A fixture export converts deterministically

- **WHEN** the converter runs twice on the same export
- **THEN** both runs write byte-identical workspace and report files
- **AND** the report names each dropped colour, relative link, criterion and tick by code

#### Scenario: Descriptions survive the editor

- **WHEN** a converted card is opened in the description editor
- **THEN** its description is not rewritten by the round trip

### Requirement: Import and file upload are safe to run as designed

The import command SHALL post the workspace once to an empty instance and never retry after a network error; a refusal (non-empty instance, oversized document, bad token) SHALL change nothing. The attachments command SHALL verify each file's checksum before sending, skip files the instance already holds, and wait out rate limits instead of failing.

#### Scenario: Importing into a non-empty instance

- **WHEN** the target instance already has boards
- **THEN** the import is refused and nothing changes

#### Scenario: Uploading twice

- **WHEN** the attachments command runs a second time
- **THEN** every file reports already-there and no bytes are sent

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

### Requirement: Third-party import and migration surfaces carry trademark notices

The **Import a board** dialog SHALL show a trademark and non-affiliation notice for the selected
third-party source: Trello while Trello is selected and Jira while Jira is selected, with no
third-party notice for Plain CSV. The Kanbanize converter SHALL carry the Kanbanize and Businessmap
trademark and non-affiliation notice in its README and command-line output. The notices SHALL NOT
change any imported, converted or uploaded data.

#### Scenario: Importing from Trello

- **WHEN** a person opens the import dialog with Trello selected
- **THEN** the dialog states that Trello is a trademark of Atlassian US, Inc. and that Kanban Toolkit is not affiliated with, associated with, authorized by, endorsed by, or sponsored by Atlassian
- **AND** selecting Plain CSV removes that notice

#### Scenario: Importing from Jira

- **WHEN** a person chooses Jira as the import source
- **THEN** the dialog shows the equivalent notice naming Jira as a trademark of Atlassian US, Inc.

#### Scenario: The Kanbanize converter

- **WHEN** a person reads the converter's README or sees its CLI usage or a successful run
- **THEN** the Kanbanize and Businessmap marks are attributed to Businessmap Ltd. with the non-affiliation statement
- **AND** the conversion and report outputs are unchanged
