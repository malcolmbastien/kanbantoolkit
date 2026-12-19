## ADDED Requirements

### Requirement: A reader's own changes stay out of their inbox

Events whose actor is the reader SHALL NOT appear in that reader's inbox or count as unread,
whether they sit on a watched item or address the reader directly. Events with no actor SHALL
remain eligible, and another reader SHALL still see the change.

#### Scenario: Own watched change stays out

- **WHEN** a person watches a card and then moves or edits it themselves
- **THEN** their inbox shows no row for that change
- **AND** their unread count does not rise

#### Scenario: Own direct notice stays out

- **WHEN** a person mentions themselves or changes their own assignment on a card
- **THEN** their inbox shows no direct row for that change

#### Scenario: A teammate's change still arrives

- **WHEN** another person changes a card that the reader watches
- **THEN** the reader's inbox shows the watched row and unread count for it

#### Scenario: An actorless system event still arrives

- **WHEN** a system event with no actor concerns the reader's watched item
- **THEN** the reader's inbox shows the row and counts it unread

#### Scenario: The demo applies the same author rule

- **WHEN** the current demo person writes watched history or addresses a notice to themselves
- **THEN** the demo inbox omits those entries and shows another person's entries as usual
