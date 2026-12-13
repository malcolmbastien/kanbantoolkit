## ADDED Requirements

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
