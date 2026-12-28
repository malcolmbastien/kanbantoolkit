## MODIFIED Requirements

### Requirement: An initiative health reason names a single card below

When an initiative health flag names exactly one item below it — blocked, waiting, overdue, due
before target, discarded, unowned, late start, ending later or still in Backlog — the reason SHALL
name that item's title. A single waiting reason SHALL also name the blocker(s) it waits on; a
single blocked reason SHALL include its blocker reason when present; a single overdue or
due-before-target reason SHALL name the relevant dates. Labels, counts, tones and the `items` list
SHALL stay unchanged, and several items SHALL keep count wording.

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

#### Scenario: One item below is overdue or due before target

- **WHEN** one item below is past its due date or due before its target plan
- **THEN** the reason names that item and its relevant dates
- **AND** the badge reads **1 overdue** or **1 due before target**

## ADDED Requirements

### Requirement: Overdue and due-before-target promises roll up from work below

`initiativeHealth` SHALL raise `overdue` (risk) for open descendants below whose due date has
passed and `dueBeforeTarget` (watch) for open descendants below whose due date precedes their own
target plan. Labels SHALL be `1 overdue`/`N overdue` and `1 due before target`/`N due before
target`, with `items` and single-item `refs`. Resolved or archived work SHALL not raise them, and
both SHALL clear when the date moves, the plan aligns or the item finishes.

#### Scenario: A child's overdue warning rolls up

- **WHEN** a child initiative or card below is past its due date
- **THEN** the parent's drawer and Health column show **N overdue** as a risk
- **AND** a single overdue item is named with its due date

#### Scenario: A child's due-before-target warning rolls up

- **WHEN** a child initiative or card below has a due date before its target plan
- **THEN** the parent's drawer and Health column show **N due before target** as a watch
- **AND** a single item is named with its dates

#### Scenario: A card already carries the warning

- **WHEN** a card already shows its own overdue or due-before-target warning
- **THEN** its drawer does not repeat the parent's rollup for that rule
- **AND** the parent initiative still shows its rolled-up count
