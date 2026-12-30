## MODIFIED Requirements

### Requirement: The workspace files view lists every attachment read-only

The app SHALL offer a Files view named by `view=files` inside the shared workspace rail with Files
current, reachable from the command palette, not the top bar or phone More. It SHALL list every
workspace file in dense rows with its name, size, upload time, kind badge, card and board context,
link to its download route, open its card and board, offer **Copy link**, and search by file name,
card or board. It SHALL NOT offer upload, rename, delete or other management.

#### Scenario: An editor opens Files

- **WHEN** a person opens Files on an instance with stored files
- **THEN** every file in the workspace is listed newest first
- **AND** each row offers opening the file, opening its card and Copy link
- **AND** no upload, rename or delete control is present

#### Scenario: Copy link

- **WHEN** a person presses Copy link on a file
- **THEN** the absolute `/api/workspace/attachments/:id` URL is copied

#### Scenario: Searching files

- **WHEN** a person searches for a file name, card title or board name
- **THEN** only matching rows remain

#### Scenario: No storage or no files

- **WHEN** the demo has no server or an instance has no file store
- **THEN** Files explains that file storage is unavailable and offers no upload
- **AND** an empty store explains that uploaded files will appear there

#### Scenario: Files is reached from the Dashboard

- **WHEN** a person looks for Files in the top bar or phone More sheet
- **THEN** no Files entry is offered there
- **AND** the workspace rail and command palette offer Files while a board Dashboard does not
