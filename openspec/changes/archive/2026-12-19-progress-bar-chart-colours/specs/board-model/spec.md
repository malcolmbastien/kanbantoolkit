## ADDED Requirements

### Requirement: Progress bars and the Cumulative Flow diagram share the root stage palette

An initiative’s stacked stage progress bar and the Flow view’s **Cumulative Flow** diagram SHALL
use the same four colours as the root-level columns’ stage hues: Slate for Backlog, Blue for Not
Started, Violet for In Progress and Emerald for Done, at the lighter stacked-display step. The bar
SHALL keep its Done → In Progress → Not Started → Backlog segment order, counts, labels and
accessible text. Child pips, column tints, stage labels and status chips SHALL keep the same hue
coding.

#### Scenario: Progress bar segments match the cumulative flow legend

- **WHEN** an initiative has leaves in all four stages and its progress bar is drawn
- **THEN** each segment’s colour equals the same stage’s band in the Cumulative Flow diagram
- **AND** each segment uses the root column’s Slate, Blue, Violet or Emerald hue
- **AND** the bar’s segment order and accessible counts are unchanged

#### Scenario: Other stage marks keep their hue coding

- **WHEN** a person reads the initiative card’s pips, the root columns or the stage chip beside the
  progress bar
- **THEN** those marks keep the same four stage hue families rather than introducing another
  palette
