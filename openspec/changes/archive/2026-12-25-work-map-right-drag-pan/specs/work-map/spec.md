## ADDED Requirements

### Requirement: Secondary-button dragging pans the Work map

On the Work map, dragging with the secondary mouse button SHALL pan the canvas wherever the press
begins, including over initiative and person nodes, without selecting a node or opening a drawer.
The browser context menu SHALL NOT interrupt the gesture, and a press without movement SHALL not
change the workspace.

#### Scenario: Right-drag over a node

- **WHEN** a person right-button drags starting on a map node
- **THEN** the map pans, no node is selected and no drawer or menu opens
- **AND** the workspace is unchanged
