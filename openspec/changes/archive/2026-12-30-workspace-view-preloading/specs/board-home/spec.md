## ADDED Requirements

### Requirement: Workspace screens preload behind a shell placeholder

Today and Files SHALL warm their code after the shared workspace shell has settled and when their
rail entries are hovered, focused or pressed. While any workspace screen's code is still arriving,
the main region SHALL show a shell-shaped placeholder with the workspace rail and page shape
instead of a blank area. A screen whose code has finished warming SHALL render on its first pass
without another loading gap.

#### Scenario: Opening Today after the shell settles

- **WHEN** a person opens Workspace Home and, after the shell has settled, chooses Today in the rail
- **THEN** the Today view opens with its rail and panels visible
- **AND** the previous screen's rail does not disappear for a blank loading region

#### Scenario: A cold workspace view still keeps its shape

- **WHEN** a person opens Files or Workspace settings directly before its code has loaded
- **THEN** the placeholder shows the workspace rail and the page's content shape
- **AND** the real view replaces it in place once its code arrives
