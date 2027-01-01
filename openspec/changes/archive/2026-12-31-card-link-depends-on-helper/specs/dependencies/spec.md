## MODIFIED Requirements

### Requirement: A Full card lists its dependency links

A Full card with at least one open dependency link SHALL show a **Links (N)** section below its
footer, and below its exit-criteria checklist when both are drawn. It SHALL list only open links in
two ordered groups: **Depends on** (*must finish first*) for items this card waits on, then
**Waiting on this** (*waiting on this card*) for items that wait on it. When no open link touches
the card, no Links section SHALL be drawn.

#### Scenario: Both directions on a Full card

- **WHEN** a Full card has an open dependency and another item openly waits on it
- **THEN** its **Links (2)** section lists the blocker under **Depends on** (*must finish first*) and the dependent under **Waiting on this** (*waiting on this card*), each with its stage pill

#### Scenario: All dependency links are closed

- **WHEN** every dependency touching a Full card is satisfied or closed
- **THEN** no **Links** section is drawn on the card face
- **AND** those links remain readable in the Relationships drawer
