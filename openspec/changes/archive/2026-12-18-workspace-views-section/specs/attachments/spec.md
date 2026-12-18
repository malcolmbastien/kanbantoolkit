## MODIFIED Requirements

### Requirement: The workspace files view lists every attachment read-only

The app SHALL offer a Files view named by `view=files`, reachable from the **Workspace views** section on **Workspace Home** apart from board actions, not the top bar, command palette or phone More. It SHALL list every workspace file with its name, size, upload time, card title and board context. Each file SHALL link to its download route, open its card and board, and offer **Copy link**. It SHALL NOT offer upload, rename, delete or other management and SHALL search by file name, card or board.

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

- **WHEN** a person looks for Files in the top bar, command palette or phone More sheet
- **THEN** no Files entry is offered there
- **AND** Workspace Home's Workspace views section offers Files, while a board Dashboard does not
