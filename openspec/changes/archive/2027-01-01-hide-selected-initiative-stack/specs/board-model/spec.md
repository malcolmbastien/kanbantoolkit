## MODIFIED Requirements

### Requirement: A wide initiative card wears a stacked identity

An unselected wide initiative card SHALL wear a rounded surface with a pale stacked sheet beneath
it, an uppercase **Initiative** label with a target glyph and a `done/total cards` pill counting
delivery leaves. It shows title, lineage, pips, progress bar, percentage, tags and people. A
category adds its soft-tint cap strip above the identity row; none with no category. Empty
initiatives draw no pill, percentage or bar.

#### Scenario: An initiative at Full

- **WHEN** an unselected initiative with delivery work below it is drawn at Full
- **THEN** its bottom stack, Initiative label, `done/total cards` pill, progress bar, percentage and
  people are visible
- **AND** it draws its own stacked identity rather than a card type strip

#### Scenario: Blocked initiative

- **WHEN** an unselected initiative is blocked
- **THEN** its surface and bottom stack use the blocked rose palette

### Requirement: Summary initiative keeps its inset stack under hover

At Summary an unselected wide initiative SHALL draw its bottom stack as an inset sheet narrower
than the card and peeking below it like the Full stack. Hovering the card SHALL NOT replace or
hide the stack.

#### Scenario: Hovering a Summary initiative

- **WHEN** a person hovers an unselected wide initiative card at Summary
- **THEN** its inset stack stays visible and keeps its width below the card

## ADDED Requirements

### Requirement: A selected wide initiative hides its stack

A selected wide initiative SHALL hide its stacked sheet so nothing hangs below or tints the
rounded corners of the selection frame. The selection frame SHALL sit on the card alone.

#### Scenario: Selecting a wide initiative

- **WHEN** a person selects a wide initiative at Full or Summary
- **THEN** its stacked sheet is hidden while selected
- **AND** the selection frame sits cleanly on the card alone
