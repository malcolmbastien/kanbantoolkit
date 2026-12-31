## ADDED Requirements

### Requirement: Workspace data shows storage and files without browser persistence controls

Workspace settings' **Workspace data** panel SHALL show the browser's **Storage used** and **Quota**
figures alongside workspace export and import. It SHALL NOT show browser persistence status,
eviction warnings or an action asking the browser to keep the workspace.

#### Scenario: Opening Workspace data

- **WHEN** a person opens Workspace settings and its Workspace data panel
- **THEN** Storage used, Quota, Export and the permitted import actions are shown
- **AND** no Persistence tile, May evict reading or Ask the browser to keep it action is drawn
