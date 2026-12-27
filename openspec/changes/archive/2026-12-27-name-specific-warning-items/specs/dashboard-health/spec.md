## ADDED Requirements

### Requirement: An initiative health reason names a single card below

When an initiative health flag names exactly one card below it — blocked, waiting, discarded,
unowned, late start, ending later or still in Backlog — the reason SHALL name that card's title.
A single waiting reason SHALL also name the blocker(s) it waits on; a single blocked reason SHALL
include its blocker reason when present. Labels, counts, tones and the `items` list SHALL stay
unchanged, and several cards SHALL keep count wording.

#### Scenario: One card below is waiting

- **WHEN** one card below an initiative waits on an open card called Gate
- **THEN** the initiative's waiting reason names both the waiting card and `“Gate” — not done yet`

#### Scenario: One card below is blocked

- **WHEN** one card below is blocked with the reason "waiting on legal"
- **THEN** the blocked reason names that card and the blocker reason
- **AND** the badge still reads **1 blocked**

#### Scenario: Several cards below wait

- **WHEN** two cards below wait on open work
- **THEN** the reason keeps the count wording and the `items` list names both cards
