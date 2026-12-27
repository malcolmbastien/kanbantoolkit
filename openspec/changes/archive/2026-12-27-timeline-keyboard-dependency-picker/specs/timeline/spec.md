## ADDED Requirements

### Requirement: The timeline link handle offers a keyboard and touch picker

Activating a writable bar's link handle by click, touch tap, Enter or Space SHALL open a searchable
picker listing only the items `canDepend` accepts as dependents for that bar. Search SHALL match
title, board and type. Choosing an item SHALL add the same wait-for `ItemLink` the drag handle
writes and close the picker; Escape or Close SHALL dismiss it. Dragging the handle onto another bar
SHALL keep its existing preview and write behaviour.

#### Scenario: Linking from the keyboard

- **WHEN** a person focuses the link handle and presses Enter
- **THEN** the dependency picker opens with the source title and eligible items only
- **AND** choosing a candidate adds the wait-for link and closes the picker

#### Scenario: Dismissing the picker

- **WHEN** the picker is open and the person presses Escape
- **THEN** the picker closes without changing any dependency

#### Scenario: Dragging still works

- **WHEN** a person drags the link handle onto another bar
- **THEN** the existing preview and atomic link write run as before
