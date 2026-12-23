## RENAMED Requirements

- FROM: `### Requirement: Warning badges sit in the top-right of a Full team card`
- TO: `### Requirement: A Full card carries one status pill in its header strip`

## MODIFIED Requirements

### Requirement: A Full card carries one status pill in its header strip

On **Full** a team card SHALL show at most one status pill in the header strip's right slot —
**Blocked**, **Unowned**, or the first warning — beside its priority square. **Blocked** is solid
rose-600 with white bold uppercase text; **Unowned** is amber-100 with amber-300 border and
amber-900 ink. Further warnings SHALL sit in a secondary body row, keeping their titles and
reasons. Initiative cards draw no aggregate flags.

#### Scenario: A late-start card

- **WHEN** a card's planned start has passed and it has not started
- **THEN** its **Late start** warning is visible with its reason title
- **AND** it is either the single status pill in the header strip or in the secondary body row

#### Scenario: More than one warning

- **WHEN** a non-blocked card has both an Unowned state and late sub-tasks
- **THEN** the Unowned pill is the header's status pill
- **AND** the late sub-task warning sits in the secondary row in the body
- **AND** the priority square follows the status pill in the strip

#### Scenario: Header strip limit

- **WHEN** a card waits on open work and is blocked
- **THEN** the strip's right holds the Blocked pill and its priority square only
- **AND** `Waiting on N` sits on the parent row in the body

### Requirement: An initiative card relies on its child pips for warnings

A Full initiative card SHALL NOT draw aggregate health-flag badges in its header or body. Its child pips SHALL retain their blocked and warning markers, and a pip preview SHALL name that child's warnings. The initiative's own late start, when it has one, MAY be shown as its single top-right warning badge unless the initiative is blocked. Aggregate flags remain in the drawer and the dashboard.

#### Scenario: An initiative with warned and blocked children

- **WHEN** an initiative's health rules raise flags for work below it
- **THEN** no aggregate warning badges are drawn on the initiative card
- **AND** the flagged child's pip wears the warning marker
- **AND** the blocked child's pip wears the blocked marker

### Requirement: Blocked supersedes warning markers

When a card itself is blocked, it SHALL show the **Blocked** badge or marker alone: no warning
badge or secondary warning row at Full, no warning triangle at Summary or Compact detail, and no
warning marker at Mini detail. The blocker-reason box, warning reasons in titles and hover readings,
and the drawer's warnings remain available.

#### Scenario: A blocked card with a warning

- **WHEN** a card is blocked and also carries a warning
- **THEN** the top-right status slot shows **Blocked** only
- **AND** no warning badge or secondary warning row is drawn beside it

#### Scenario: A blocked card at Summary or Mini

- **WHEN** a blocked card is drawn at Compact, Summary or Mini detail
- **THEN** it shows the blocked badge or marker
- **AND** it shows no warning triangle or warning marker
