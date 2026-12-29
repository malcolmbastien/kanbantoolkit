## RENAMED Requirements

- FROM: `### Requirement: Progress bars and the Cumulative Flow diagram share the Delivery chart palette`
- TO: `### Requirement: Progress bars and the Cumulative Flow diagram share the Delivery column palette`

## MODIFIED Requirements

### Requirement: Progress bars and the Cumulative Flow diagram share the Delivery column palette

An initiative's stacked stage progress bar and the Flow view's **Cumulative Flow** diagram SHALL use
the Delivery column palette in both themes: Committed blue, In Progress burnt terracotta and Done
emerald, with legacy Backlog slate as Ideas and Not Started as Committed. The bar SHALL keep its
Done → In Progress → Not Started → Backlog order, counts, labels and accessible text; its neutral
track, gridlines and axis SHALL use the themed chart furniture tokens.

#### Scenario: Progress bar segments match the cumulative flow legend

- **WHEN** an initiative has leaves in all four stages and its progress bar is drawn
- **THEN** each segment's colour equals the same stage's band in the Cumulative Flow diagram
- **AND** each segment uses the Delivery column palette's blue, burnt terracotta or emerald hue
- **AND** the bar's segment order and accessible counts are unchanged

#### Scenario: Other stage marks keep their hue coding

- **WHEN** a person reads the initiative card's pips, the drawer Flow split or the dashboard chart marks
- **THEN** those marks use the same Delivery column palette as the board
- **AND** board columns, stage chips and the Timeline legend keep their six-family column palette

### Requirement: Stage columns use six distinct colour families

The six top-level stage columns SHALL use distinct colour families across both boards: Ideas Slate,
Explore Yellow, Ready to commit Warm Taupe, Committed Blue, In Progress Orange and Done Emerald;
Backlog aliases Ideas and Not Started aliases Committed. Columns, chips, Timeline and Delivery
progress bars, pips and chart marks SHALL keep that family in both themes, with no family shared
across Discovery and Delivery. Rose stays Blocked/WIP breach and amber warnings; names,
dashed/solid frames and queue gates keep colour from being the only cue.

#### Scenario: The six stage columns

- **WHEN** a team board shows its Discovery and Delivery columns
- **THEN** Ideas, Explore, Ready to commit, Committed, In Progress and Done use six different colour families in the light theme
- **AND** the dark theme preserves each stage's hue and contrast

#### Scenario: Stage marks agree

- **WHEN** a stage appears on a column, a stage chip, the Timeline legend, a progress bar or a pip
- **THEN** each uses the same six-family column palette
- **AND** Delivery progress uses the blue/burnt terracotta/emerald Delivery families without borrowing Discovery's slate, yellow or taupe

#### Scenario: A status signal is not a stage hue

- **WHEN** a card is blocked or a column is over its WIP limit
- **THEN** its status treatment uses the reserved rose language and does not repaint the stage family
