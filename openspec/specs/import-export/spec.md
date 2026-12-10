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
