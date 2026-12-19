# inbox Specification

## Purpose

Defines what a person's inbox carries: watched-item changes and notices addressed directly to
the reader, how they share a read cursor, and how each row is worded for the person it names.

## Requirements

### Requirement: The inbox carries watched work and notices addressed to the reader

A person's inbox SHALL show events on watched items from when each watch began, plus events
addressed directly to the reader: a mention, an assignment or a removal, whether or not they watch
the card. Each event SHALL appear once, share the read cursor and open the card where it lives.

#### Scenario: Notice for somebody else stays out

- **WHEN** a card change names or assigns another person and the reader only watches the card
- **THEN** the reader's inbox keeps the neutral watched row and never the direct notice

#### Scenario: A comment mention reaches a non-watcher

- **WHEN** a person comments on a card and mentions a teammate who does not watch it
- **THEN** the mentioned teammate's inbox shows one `item.noted` row for that comment
- **AND** it is addressed to them directly and is unread until they mark the inbox read

#### Scenario: A description tag reaches the mentioned person once

- **WHEN** a card description newly tags a teammate who does not watch the card
- **THEN** that teammate's inbox shows one `item.mentioned` row for the description mention
- **AND** saving the same description again does not add a second row

#### Scenario: An assignment and a removal reach the named person

- **WHEN** a person assigns a teammate to a card who does not watch it
- **THEN** the teammate's inbox shows an `item.updated` row addressed as an assignment
- **AND** when that teammate is later removed, the inbox shows a removal row after the cursor
  without requiring a watch

#### Scenario: A named watcher sees one row

- **WHEN** a teammate who watches a card is mentioned on it or assigned to or removed from it
- **THEN** the inbox shows the event once with its direct notice wording
- **AND** marking the inbox read marks that row read too

### Requirement: Direct notices state the reader's relationship

An inbox sentence for a directly addressed event SHALL name the actor and address the reader as
“you”: a comment mention SHALL read “mentioned you in a comment on …”, a description mention
SHALL read “mentioned you in the description of …”, an assignment SHALL read “assigned you to …”,
and a removal SHALL read “removed you from …”. A watched event that did not name the reader SHALL
keep the neutral sentence for its event type.

#### Scenario: Direct comment mention wording

- **WHEN** Maya mentions Riley in a card comment
- **THEN** Riley's inbox row reads “Maya mentioned you in a comment on …”

#### Scenario: Direct description mention wording

- **WHEN** Maya newly tags Riley in a card description
- **THEN** Riley's inbox row reads “Maya mentioned you in the description of …”

#### Scenario: Assignment and removal wording

- **WHEN** Maya assigns Riley to a card and later removes Riley from it
- **THEN** Riley's inbox rows read “Maya assigned you to …” and “Maya removed you from …”

#### Scenario: Watcher wording stays neutral

- **WHEN** Maya assigns somebody else on a card that Riley watches without being named
- **THEN** Riley's inbox row says Maya edited the card (assignees), not that Riley was assigned

### Requirement: The demo inbox derives the same direct notices

The browser-only demo SHALL derive watched rows and direct mention and assignment notices from the
item histories, using the latest history edit's description mention ids and assignment ids, and
SHALL address them to the current demo person without requiring a watch. The demo SHALL NOT store
a second notification history.

#### Scenario: Demo mention and assignment rows

- **WHEN** a demo browser writes a comment mention, tags a description, or adds and removes an
  assignee, and then views the named person's inbox
- **THEN** the inbox shows the same direct wording for that person
- **AND** another person who watches the card does not get the direct wording unless named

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
