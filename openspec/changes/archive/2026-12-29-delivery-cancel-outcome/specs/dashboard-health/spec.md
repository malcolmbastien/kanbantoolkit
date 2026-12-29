## MODIFIED Requirements

### Requirement: An initiative health reason names a single card below

When an initiative health flag names exactly one item below it — blocked, waiting, overdue, due
before target, cancelled, unowned, late start, ending later or still in Backlog — the reason SHALL
name that item's title. It SHALL name blockers for waiting, the blocker reason for blocked, and the
relevant dates for overdue or due before target. Labels, counts, tones and `items` SHALL stay
unchanged; several items SHALL keep count wording.

#### Scenario: One card below is waiting

- **WHEN** one card below an initiative waits on an open card called Gate
- **THEN** the initiative's waiting reason names both the waiting card and `“Gate” — not done yet`

#### Scenario: One card below is blocked

- **WHEN** one card below is blocked with the reason "waiting on legal"
- **THEN** the blocked reason names that card and the blocker reason
- **AND** the badge still reads **1 blocked**

#### Scenario: One card below was cancelled

- **WHEN** one delivery card below an initiative is cancelled
- **THEN** the health badge reads **1 cancelled** and the reason names that card

#### Scenario: Several cards below wait

- **WHEN** two cards below wait on open work
- **THEN** the reason keeps the count wording and the `items` list names both cards

#### Scenario: One item below is overdue or due before target

- **WHEN** one item below is past its due date or due before its target plan
- **THEN** the reason names that item and its relevant dates
- **AND** the badge reads **1 overdue** or **1 due before target**
