## MODIFIED Requirements

### Requirement: Board templates are managed in Workspace Home

Templates SHALL be a left-rail Workspace Home destination when the person may manage templates,
using the existing editor and flow. Template cards SHALL be compact blue blueprint sheets —
graph-paper surface, inset plate line, **Template** mark, kind badge, flow/lane counts, quiet
**Open design** — with **Use template**, Open design, Duplicate, Rename and Delete in the menu.
They SHALL NOT repeat a primary Use template button on every card or show preview blocks, filler
copy or counts.

#### Scenario: Managing templates from the home

- **WHEN** an authorized person opens Templates from the rail
- **THEN** the Templates destination is active and compact blueprint template cards are shown without a rail count
- **AND** choosing Use template in the preview or menu, Open design, Duplicate, Rename or Delete template performs the matching action

#### Scenario: A template card is distinct and compact

- **WHEN** a template card is drawn on Workspace Home
- **THEN** it has a blue graph-paper blueprint surface with an inset plate line, a Template mark and no board reading strip
- **AND** it has no heavy Use template button and stays compact without an empty description area
