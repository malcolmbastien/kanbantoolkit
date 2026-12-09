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

When a card itself is blocked, it SHALL show the **Blocked** badge or marker alone in the top-right corner. It SHALL NOT also show warning badges at Full detail, the warning triangle at Summary detail, or the warning marker at Mini detail. The blocker-reason box, warning reasons in titles and hover readings, and the drawer's warnings remain available.

#### Scenario: A blocked card with a warning

- **WHEN** a card is blocked and also carries a warning
- **THEN** the top-right corner shows **Blocked** only
- **AND** no warning badge or marker is drawn beside it

#### Scenario: A blocked card at Summary or Mini

- **WHEN** a blocked card is drawn at Summary or Mini detail
- **THEN** it shows the blocked badge or marker
- **AND** it shows no warning triangle or warning marker

### Requirement: A warning's reasons stay reachable

Moving or removing a warning badge SHALL NOT remove its reason. Each badge keeps its title, child pip previews name their warnings, Mini and Summary readings keep their reasons in hover and accessible names, and the drawer keeps the full warning list.

#### Scenario: Reading the reason

- **WHEN** a reader hovers or focuses a moved warning badge
- **THEN** its reason is given in the same words as before
