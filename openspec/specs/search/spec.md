# search Specification

## Purpose

Defines what a query finds on a card and how the answer explains itself.

## Requirements

### Requirement: Search reads the words on the card

A search SHALL match, case-insensitively, a card's title, description, external link label and its
notes. A move or an edit is not a note and SHALL NOT be searched. Archived cards SHALL be left out of
the global result list.

#### Scenario: A word in a note

- **WHEN** a note contains the query and no other field does
- **THEN** the card is a result
- **AND** the match says it was found in a note

### Requirement: A result says where it matched

Each result SHALL carry the field that matched and an excerpt around the hit, with the matched text
distinguishable from the text before and after it.

#### Scenario: Title wins over body

- **WHEN** the query appears in both the title and the description
- **THEN** the result names the title as the field

### Requirement: The answer is scoped to the caller's workspace

Search SHALL return only cards in the caller's workspace, and SHALL NOT reveal a card from another
workspace through a match or a count.

#### Scenario: A card in another workspace

- **WHEN** a query matches a card in a workspace the caller is not in
- **THEN** it is absent from the answer

### Requirement: Description references are searched by their labels

Explanations of a search hit in a card description SHALL read inline card and teammate references
by the `#Title` and `@Name` labels the description shows, resolving current titles where the
workspace knows them, and SHALL NOT show the stored reference markup or target ids.

#### Scenario: Searching a card description with a reference

- **WHEN** a query matches words around a card reference in a description
- **THEN** the result excerpt shows the reference as `#Title` or `@Name`
- **AND** no target id appears in the excerpt

### Requirement: The board Search view groups its filters

The board Search view SHALL keep its filters in one labelled block: a header with the active filter
count and **Clear filters** when any is active, six aligned fields for type, person, priority, tag,
initiative and age, then separate **Stage** and **Signals** groups. On a phone the filters SHALL
remain folded behind the **Filters** toggle until opened.

#### Scenario: Reading the filters on a wide window

- **WHEN** a person opens the board Search view
- **THEN** the six fields share one aligned row of equal width
- **AND** Stage and Signals appear as separate labelled groups below them
- **AND** the header says **No filters**

#### Scenario: Narrowing the results

- **WHEN** a person chooses a filter
- **THEN** the header names how many filters are active and offers **Clear filters**
- **AND** clearing them restores **No filters** and removes the clear control

#### Scenario: On a phone

- **WHEN** the Search view opens on a phone
- **THEN** the filter block stays behind the **Filters** toggle until it is opened
