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
