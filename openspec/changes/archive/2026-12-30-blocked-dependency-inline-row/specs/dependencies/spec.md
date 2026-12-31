## RENAMED Requirements

- FROM: `### Requirement: Relationships shows a blocked-dependency notice above Depends on`
- TO: `### Requirement: Relationships marks a blocked dependency on its own row`

## MODIFIED Requirements

### Requirement: Relationships marks a blocked dependency on its own row

In the side drawer's **Relationships** tab, a linked dependency item marked blocked SHALL be marked
in place on its one **Depends on** row: a pale rose row surface, a rose **Blocked** badge, and the
blocker reason in the row title when present. It SHALL NOT be repeated in a separate notice or
duplicate row. Unblocked dependency rows SHALL keep their ordinary surface and no Blocked badge, and
each row SHALL keep its remove control.

#### Scenario: A dependency item is blocked

- **WHEN** a person opens Relationships for a card with one blocked dependency item
- **THEN** the blocked item appears once as an ordinary dependency row
- **AND** that row carries a pale rose surface, a rose Blocked badge and the reason in its title
- **AND** no separate blocked-dependency notice is drawn

#### Scenario: No dependency item is blocked

- **WHEN** a card's dependency items are open or done but none is marked blocked
- **THEN** every dependency row keeps its ordinary surface and shows no Blocked badge
- **AND** the dependency links remain readable in the drawer
