## MODIFIED Requirements

### Requirement: An exit-criteria move previews its refusal while dragging

While a card or group is dragged over a destination leaving a cell with unticked exit criteria,
the drag preview SHALL refuse: the gap SHALL turn rose, and a hint in front of the dragged card
SHALL read **Exit criteria open** with the cell and remaining count. The target lane SHALL carry
`data-drop-refusal` and a no-drop cursor, and no card SHALL change. Repositioning in the same cell
or a fully ticked cell SHALL keep the ordinary gap; releasing SHALL still raise the move-blocked
notice.

#### Scenario: Dragging over another cell with a criterion open

- **WHEN** a person drags a card in Backlog with one unticked exit criterion over Done
- **THEN** Done's would-be gap turns rose but carries no text hidden under the card
- **AND** a hint in front of the card reads `Exit criteria open` and `Backlog has 1 unticked exit criterion.`
- **AND** Done carries `data-drop-refusal` and a no-drop cursor while it is hovered
- **AND** releasing leaves the card in Backlog and raises the existing move-blocked notice

#### Scenario: Repositioning stays allowed

- **WHEN** the same card is dragged within Backlog, or its last criterion is ticked before dragging
- **THEN** Backlog or Done shows the ordinary gap with no refusal marker or blocked hint

#### Scenario: A group carries a blocked card

- **WHEN** a selection contains a card whose cell has an unticked criterion and the destination
  would leave that cell
- **THEN** the whole group's drop preview is refused with the hint in front of the card
