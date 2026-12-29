## RENAMED Requirements

- FROM: `### Requirement: Progress bars and the Cumulative Flow diagram share the root stage palette`
- TO: `### Requirement: Progress bars and the Cumulative Flow diagram share the Delivery chart palette`

## MODIFIED Requirements

### Requirement: Progress bars and the Cumulative Flow diagram share the Delivery chart palette

An initiative's stacked stage progress bar and the Flow view's **Cumulative Flow** diagram SHALL use
the semantic Delivery chart palette from Google Stitch's Delivery Views review: Slate for
Committed/Not Started, Indigo for In Progress and Sage Green for Done, in both themes. The bar SHALL
keep its Done → In Progress → Not Started → Backlog order, counts, labels and accessible text, and
its neutral track, chart gridlines and chart axis text SHALL use the themed chart furniture tokens.

#### Scenario: Progress bar segments match the cumulative flow legend

- **WHEN** an initiative has leaves in all four stages and its progress bar is drawn
- **THEN** each segment's colour equals the same stage's band in the Cumulative Flow diagram
- **AND** each segment uses the chart palette's Slate, Indigo or Green hue
- **AND** the bar's segment order and accessible counts are unchanged

#### Scenario: Other stage marks keep their hue coding

- **WHEN** a person reads the initiative card's pips, the drawer Flow split or the dashboard chart marks
- **THEN** those marks use the same Delivery chart palette
- **AND** board columns, stage chips and the Timeline legend keep their six-family column palette

### Requirement: Stage columns use six distinct colour families

The six top-level stage columns SHALL use distinct colour families: Ideas Slate, Explore Yellow,
Ready to commit Warm Taupe, Committed Blue, In Progress Orange and Done Emerald; Backlog aliases
Ideas and Not Started aliases Committed. Every column surface and stage chip SHALL read the same
family in light and dark. Delivery progress and chart marks SHALL use the separate semantic chart
palette. Rose stays Blocked / WIP breach in both flows and amber warnings. Names, dashed Discovery
solid Delivery frames and queue-gate cues SHALL keep identity from relying on colour alone.

#### Scenario: The six stage columns

- **WHEN** a team board shows its Discovery and Delivery columns
- **THEN** Ideas, Explore, Ready to commit, Committed, In Progress and Done use six different colour families in the light theme
- **AND** the dark theme preserves each stage's hue and contrast

#### Scenario: Stage marks agree

- **WHEN** a stage appears on a column, a stage chip or the Timeline legend
- **THEN** each uses the same column stage family
- **AND** progress bars and pips use the Delivery chart palette instead of the column family

#### Scenario: A status signal is not a stage hue

- **WHEN** a card is blocked or a column is over its WIP limit
- **THEN** its status treatment uses the reserved rose language and does not repaint the stage family
