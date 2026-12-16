# card-alerts Specification

## Purpose

Defines where a card shows that it is blocked or carries a warning, at every level of detail.

## Requirements

### Requirement: Warning badges sit in the top-right of a Full team card

A Full team card SHALL show its warning badges in the header's top-right cluster, in the slot the **Blocked** badge uses. They SHALL NOT be drawn below the parent line. This covers Late start, Unowned and a rolled-up blocked-below pill.

#### Scenario: A late-start card

- **WHEN** a card's planned start has passed and it has not started
- **THEN** its **Late start** badge is in the top-right header cluster
- **AND** it is above the parent line

### Requirement: An initiative card relies on its child pips for warnings

A Full initiative card SHALL NOT draw aggregate health-flag badges in its header or body. Its child pips SHALL retain their blocked and warning markers, and a pip preview SHALL name that child's warnings. The initiative's own late start, when it has one, MAY be shown as its single top-right warning badge unless the initiative is blocked. Aggregate flags remain in the drawer and the dashboard.

#### Scenario: An initiative with warned and blocked children

- **WHEN** an initiative's health rules raise flags for work below it
- **THEN** no aggregate warning badges are drawn on the initiative card
- **AND** the flagged child's pip wears the warning marker
- **AND** the blocked child's pip wears the blocked marker

### Requirement: Blocked supersedes warning markers

When a card itself is blocked, it SHALL show the **Blocked** badge or marker alone in the top-right corner. It SHALL NOT also show warning badges at Full detail, the warning triangle at Summary or Compact detail, or the warning marker at Mini detail. The blocker-reason box, warning reasons in titles and hover readings, and the drawer's warnings remain available.

#### Scenario: A blocked card with a warning

- **WHEN** a card is blocked and also carries a warning
- **THEN** the top-right corner shows **Blocked** only
- **AND** no warning badge or marker is drawn beside it

#### Scenario: A blocked card at Summary or Mini

- **WHEN** a blocked card is drawn at Compact, Summary or Mini detail
- **THEN** it shows the blocked badge or marker
- **AND** it shows no warning triangle or warning marker

### Requirement: A warning's reasons stay reachable

Moving or removing a warning badge SHALL NOT remove its reason. Each badge keeps its title, child pip previews name their warnings, Mini, Compact and Summary readings keep their reasons in hover and accessible names, and the drawer keeps the full warning list.

#### Scenario: Reading the reason

- **WHEN** a reader hovers or focuses a moved warning badge
- **THEN** its reason is given in the same words as before

### Requirement: The drawer warns when a promise undercuts its plan

When an item's due date falls before its target end — or before its only target date when there is no end — its side drawer SHALL list a **Due before target** warning naming both dates, for cards and initiatives alike. A due date on or after that target date, an item with no target date, and finished or archived work carry no such warning. It SHALL NOT change any date, status, rollup or section, or block a move.

#### Scenario: A card promised before its planned finish

- **WHEN** a card is due on 5 November and its target window ends on 10 November
- **THEN** its drawer lists **Due before target** among its warnings
- **AND** the warning names both dates

#### Scenario: An initiative promised before its planned finish

- **WHEN** an initiative is due on 5 November and its target window ends on 10 November
- **THEN** its drawer lists **Due before target** among its own warnings, beside any health findings about the work below

#### Scenario: The promise is on or after the planned finish

- **WHEN** a card is due on 10 November and its target window ends on 10 November
- **THEN** its drawer does not list **Due before target**

#### Scenario: There is no target date

- **WHEN** an item has a due date and no target date
- **THEN** its drawer does not list **Due before target**, and no reading is invented

### Requirement: Compact detail draws one line per card

The Detail dial SHALL offer **Compact** between Mini and Summary. A Compact card SHALL be one line:
colour edge, truncated title, blocked or warning mark, exit-criteria chip when its cell lists any,
initiative percentage, due chip and first person. Its accessible name and hover/focus layer SHALL
carry type, parent, people, dependencies, exit-criteria counts and warning reasons. It SHALL still
open, drag, take its menu and show selection; the choice is remembered per board.

#### Scenario: A row reads at a glance

- **WHEN** a board is drawn at Compact detail
- **THEN** each card is one line under 36px tall
- **AND** its title, colour edge, due day, first person and any exit-criteria chip are on that line

#### Scenario: A cell with exit criteria

- **WHEN** a Compact card's cell lists exit criteria
- **THEN** its row shows the compact exit-criteria chip
- **AND** the accessible name and reading layer carry the ticked and total counts

#### Scenario: The row keeps the whole reading

- **WHEN** a Compact card is blocked or carries a warning
- **THEN** the row shows **Blocked** or the warning triangle alone
- **AND** its accessible name and the reading layer carry the reason

#### Scenario: Hovering or focusing a Compact row

- **WHEN** a reader hovers or focuses a Compact card
- **THEN** the same reading layer a Mini tile opens is shown beside it
- **AND** the layer takes no pointer events and the row does not change height
- **AND** the row has no native title tooltip to overlap it

#### Scenario: Compact behaves like any card

- **WHEN** a person clicks or drags a Compact card
- **THEN** the drawer opens or the card moves as at any detail
- **AND** the choice survives a reload
