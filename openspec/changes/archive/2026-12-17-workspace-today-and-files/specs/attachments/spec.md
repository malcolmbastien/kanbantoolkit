## ADDED Requirements

### Requirement: The workspace files view lists every attachment read-only

The app SHALL offer a Files view named by `view=files` and reachable from the workspace navigation,
command palette and phone's More sheet. It SHALL list every file uploaded in the workspace with its
name, size, upload time, card title and board context. Each file SHALL link to the existing
download route, navigate to its card and board, and offer **Copy link**. It SHALL NOT offer
upload, rename, delete or any other file management. It SHALL support searching files by name, card
or board.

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

### Requirement: A workspace attachments list route

`GET /api/workspace/attachments` SHALL require `board.read`, SHALL answer with this workspace's
attachment records newest first, and SHALL answer 503 when no blob store is configured. Records
from another workspace SHALL NOT be listed.

#### Scenario: Listing a workspace's files

- **WHEN** a viewer asks `/api/workspace/attachments`
- **THEN** the answer is 200 with the workspace's files newest first
- **AND** files from another workspace are absent

#### Scenario: No blob store

- **WHEN** an instance without a blob store receives the list request
- **THEN** it answers 503 with `attachments are not configured`
