## ADDED Requirements

### Requirement: The workspace name is visible and follows a rename

An instance SHALL show the workspace's own name in its top bar brand label, on workspace pages in
the phone top bar, on the sign-in gate and as the browser title suffix. Saving a new name in
**Workspace settings → This workspace** SHALL update those readings immediately without leaving the
settings screen, persist across a reload and keep the workspace records in step. The browser-only
demo SHALL keep **Kanban Toolkit**.

#### Scenario: Renaming the workspace

- **WHEN** a workspace administrator saves a new workspace name
- **THEN** the top bar and browser title show the new name immediately
- **AND** the settings screen stays in place and confirms the save
- **AND** after a reload the top bar and title still show the new name

#### Scenario: The browser-only demo

- **WHEN** the demo runs without an instance
- **THEN** the brand and title read Kanban Toolkit
