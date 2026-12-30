# sync Specification

## Purpose

Defines how a browser's working copy, the server's workspace and two editors of one card stay
consistent, including while a tab is offline.

## Requirements

### Requirement: The server's answer is the version the app keeps

An accepted write SHALL answer with the server's stored version of the changed entity, and the
browser SHALL replace its cache with that answer. A write SHALL name the revision it was based on; a
write based on a revision the workspace has moved past SHALL be refused with `409` and the current
value, never applied and never silently dropped.

#### Scenario: A stale card edit

- **WHEN** a browser saves a card from revision 3 after the server has stored revision 4
- **THEN** the save is refused with 409
- **AND** the answer carries the stored card

### Requirement: A card somebody has open is leased

Opening a card SHALL take a lease for that tab, and another tab SHALL see the holder rather than an
editable card. A refused lease SHALL be read-only and SHALL name the holder. A lease SHALL expire so a
closed tab cannot lock a card forever.

#### Scenario: A second tab opens a held card

- **WHEN** a card is held by another session
- **THEN** the second tab's fields are read-only
- **AND** it names who holds the card

### Requirement: A change made offline is queued and replayed

A write made while the server is unreachable SHALL be kept by the browser and replayed when the
connection returns. A replayed create or update SHALL be idempotent: the same change applied twice
SHALL leave one result.

#### Scenario: A card made offline

- **WHEN** a card is created while the server is unreachable
- **THEN** it appears in the browser immediately
- **AND** it reaches the server when the connection returns

### Requirement: A change is announced, never carried

The live channel SHALL tell a listening browser that the workspace's feed moved, and SHALL NOT carry
the changed data. A browser that cannot hold a socket SHALL poll the same feed.

#### Scenario: Another person moves a card

- **WHEN** one browser moves a card
- **THEN** another signed-in browser is nudged to read the feed
- **AND** the nudge itself contains no card content

### Requirement: Objective attribution changes persist on an instance

The app SHALL send an objective mapping or unmapping to the instance as one
`item.attribute` write, so a mapped initiative is still mapped after a reload. A refused or
unreachable write SHALL restore the local attribution and say why. Attribution writes SHALL NOT
change decomposition edges.

#### Scenario: Mapping survives a reload

- **WHEN** a signed-in user maps a root initiative to an objective and reloads the workspace
- **THEN** the initiative still serves that objective

#### Scenario: A live card lease refuses the change

- **WHEN** another tab holds the initiative open and the mapping write is refused with `423`
- **THEN** the local attribution is restored
- **AND** the refusal names the holder

#### Scenario: The same tab maps from an open card

- **WHEN** the tab that holds the initiative open changes its objective from the drawer
- **THEN** the mapping write is accepted and persists across a reload

#### Scenario: Nested initiative is refused

- **WHEN** the route is asked to map a nested initiative
- **THEN** it answers `422` and changes no attribution or parent edge

### Requirement: Board organization writes are whole documents

Category and label definitions SHALL be written through the vocabulary document with its revision,
validation and permissions; board assignments SHALL ride on the design document with its revision.
Vocabulary documents SHALL include General; stale writes SHALL be refused with 409. Unknown
categories read as General; unknown labels are ignored. Writes changing an archived board, its
design or cards SHALL be refused with `409 board_archived`; unarchive-only writes SHALL pass.

#### Scenario: Create a label and assign it

- **WHEN** a signed-in person creates a label and assigns it to a board
- **THEN** the vocabulary document carries the label and the design document carries the board assignment
- **AND** a reload shows the same label on the board

#### Scenario: Vocabulary arrives after the assignment

- **WHEN** a board design naming a new category or label reaches the server before the vocabulary document
- **THEN** the board's missing or unknown category is stored and read as General until the definition exists
- **AND** once the vocabulary lands the board reads with its category and labels

#### Scenario: General is required and archived boards refuse writes

- **WHEN** a vocabulary write omits General or tries to rename/delete it
- **THEN** the write is refused and nothing changes
- **WHEN** a design or item write targets an archived board
- **THEN** the server refuses it with `409 board_archived` and the stored board is unchanged
- **WHEN** the same design write only clears the archived flags
- **THEN** the write is accepted and the board becomes editable

#### Scenario: A stale organization write

- **WHEN** one person writes a vocabulary or design document based on an old revision
- **THEN** the write is refused with 409 and the stored document is unchanged
