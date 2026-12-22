## ADDED Requirements

### Requirement: Warning chips stay on one row without layout shift

In the item drawer's warning section, warning chips SHALL sit on one non-wrapping row that
scrolls sideways when their labels exceed the available width. The drawer's scrolling region
SHALL reserve its scrollbar gutter so an expansion that brings up a scrollbar SHALL NOT change the
content width, rewrap the chips or move them.

#### Scenario: Expanding a warning causes overflow

- **WHEN** a person opens an initiative warning and the expanded details make the drawer scroll
- **THEN** the warning chips keep their positions on one row
- **AND** the warning section keeps its width and the chips do not wrap

#### Scenario: More warnings than fit

- **WHEN** an initiative carries more warning chips than fit on one line
- **THEN** the chips stay on one row and the strip scrolls sideways rather than wrapping
