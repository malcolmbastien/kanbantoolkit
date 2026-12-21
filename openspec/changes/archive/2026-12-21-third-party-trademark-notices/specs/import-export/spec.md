## ADDED Requirements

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
