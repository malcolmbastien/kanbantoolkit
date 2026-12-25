## ADDED Requirements

### Requirement: A selected initiative opens its full drawer

The Work map's selected-initiative inspector SHALL offer an **Open initiative** action. Choosing it
SHALL open that initiative's standard item drawer for the same board while leaving the Work map's
current reading and selected node in place. The Work map itself SHALL remain read-only; the opened
drawer follows the workspace's normal item-drawer permissions and editing rules, and closing the
drawer SHALL return to the Work map.

#### Scenario: Opening and closing the selected initiative

- **WHEN** a person selects an initiative on the Work map and chooses **Open initiative**
- **THEN** the full item drawer opens for that initiative on its board
- **AND** the Work map keeps its reading and selection with the drawer open
- **AND** closing the drawer returns to the Work map without changing workspace data
