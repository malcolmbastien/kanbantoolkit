## ADDED Requirements

### Requirement: Only an initiative breaks down into items

In the card drawer's **Relationships** tab, a card SHALL NOT show a **Breaks down into** section,
because a parent must always be an initiative and a card can never have children. The card keeps
its parent chain, dependencies and card mentions. An initiative with nothing below it keeps the
empty **Breaks down into** section, saying nothing sits there yet.

#### Scenario: A card's Relationships tab

- **WHEN** a person opens a card's **Relationships** tab
- **THEN** the tab shows the parent chain, dependencies and card mentions
- **AND** it shows no **Breaks down into** heading or empty child message

#### Scenario: An initiative with nothing below it

- **WHEN** a person opens the **Relationships** tab of an initiative with no children
- **THEN** **Breaks down into** announces that nothing sits under it yet
