## MODIFIED Requirements

### Requirement: Program boards manage linked workflows

The **Linked workflows** section header SHALL state how many workflows roll up there, with one
band per linked workflow. Its link action SHALL open a two-step searchable picker: choose a
candidate board first, then one of that board's remaining linkable workflows, with a back control.
The Boards tab in Board settings SHALL list linked and candidate workflows and offer the same link
and unlink actions.

#### Scenario: Linking from the picker

- **WHEN** a person in Edit layout presses **Link a workflow**, chooses a board and then chooses one of its workflows
- **THEN** a band for that workflow appears and the picker closes
- **AND** the workflow step offers only the chosen board's remaining linkable workflows
- **AND** a back control returns to the board step

#### Scenario: Toggling from Board settings

- **WHEN** a person checks or unchecks a workflow on the Boards tab
- **THEN** that workflow is linked or unlinked without disturbing the board's other workflow links
