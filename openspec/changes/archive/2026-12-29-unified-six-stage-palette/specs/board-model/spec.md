## RENAMED Requirements

- FROM: `### Requirement: Progress bars and the Cumulative Flow diagram share the Delivery column palette`
- TO: `### Requirement: Progress bars and the Cumulative Flow diagram share the unified stage palette`

## MODIFIED Requirements

### Requirement: The lane info glyph stays easy to spot

Every lane's info control SHALL draw a 15px glyph at 2.25 stroke in a 24px hit target. It SHALL use its stage's offset ink — violet for Ideas/Backlog, amber for Explore, taupe for Ready to commit, slate for Committed/Not Started, indigo for In Progress and green for Done — including nested cells. An over-limit header in Discovery or Delivery shows it white, and a collapsed header uses slate. It SHALL show policy and exit criteria without changing work readings.

#### Scenario: An over-limit lane

- **WHEN** a Delivery lane is over its WIP limit and carries a policy or exit criteria
- **THEN** its info glyph is 15px and full white on the rose header
- **AND** its hit target is still at least 24px square

#### Scenario: An over-limit discovery lane

- **WHEN** a Discovery lane is over its WIP limit and carries a policy or exit criteria
- **THEN** its info glyph is 15px and full white on the rose header
- **AND** its hit target is still at least 24px square

#### Scenario: An ordinary lane

- **WHEN** any lane header shows its info control
- **THEN** the glyph is 15px with the same 2.25 stroke

#### Scenario: A stage-tinted lane

- **WHEN** info controls appear on Backlog, Ideas, Explore, Ready to commit, Committed, In Progress and Done columns
- **THEN** each icon takes its stage's offset ink — violet, amber, taupe, slate, indigo and green
- **AND** a nested cell in a stage uses the same offset ink as its stage

### Requirement: Progress bars and the Cumulative Flow diagram share the unified stage palette

An initiative's stacked stage progress bar and the Flow view's **Cumulative Flow** diagram SHALL use
the unified six-stage palette in both themes: Done green, In Progress indigo and Committed slate,
with legacy Backlog as Ideas violet and Not Started as Committed slate. Progress segments SHALL use
the lighter Stitch segment tones while columns keep their deeper accents. The bar SHALL keep its
Done → In Progress → Not Started → Backlog order, counts, labels and accessible text.

#### Scenario: Progress bar segments match the cumulative flow legend

- **WHEN** an initiative has leaves in all four stages and its progress bar is drawn
- **THEN** each segment's colour equals the same stage's band in the Cumulative Flow diagram
- **AND** each segment uses the same stage family in its lighter segment tone: green for Done,
  indigo for In Progress, slate for Committed and violet for legacy Backlog
- **AND** the neutral track, gridlines and axis use the themed chart furniture tokens
- **AND** the bar's segment order and accessible counts are unchanged

#### Scenario: Other stage marks keep their hue coding

- **WHEN** a person reads the initiative card's pips, the drawer Flow split, the Strategy map's
  objective progress or the dashboard chart marks
- **THEN** those marks use the same unified six-stage segment tones as the board
- **AND** board columns, stage chips and the Timeline legend keep their six-family column accents

### Requirement: Stage columns use six distinct colour families

The six top-level stage columns SHALL use distinct colour families across both boards: Ideas
plum/violet, Explore amber, Ready to commit warm taupe, Committed slate, In Progress indigo and
Done green; Backlog aliases Ideas and Not Started aliases Committed. Columns, chips, Timeline,
progress bars, pips and chart marks SHALL keep that family in both themes, with none shared
across Discovery and Delivery.

#### Scenario: The six stage columns

- **WHEN** a team board shows its Discovery and Delivery columns
- **THEN** Ideas, Explore, Ready to commit, Committed, In Progress and Done use six different colour families in the light theme
- **AND** the dark theme preserves each stage's hue and contrast

#### Scenario: Stage marks agree

- **WHEN** a stage appears on a column, a stage chip, the Timeline legend, a progress bar or a pip
- **THEN** each uses the same six-family palette
- **AND** progress uses the lighter segment tone of its column's family, with Delivery progress
  Committed slate → In Progress indigo → Done green and Discovery violet/amber/taupe
- **AND** no family is shared across Discovery and Delivery

#### Scenario: A status signal is not a stage hue

- **WHEN** a card is blocked or a column is over its WIP limit
- **THEN** its status treatment uses the reserved rose language and does not repaint the stage family
- **AND** amber warning pills and emerald success/health readings stay separate from stage fills
