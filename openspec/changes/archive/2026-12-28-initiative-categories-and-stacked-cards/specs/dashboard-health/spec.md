## ADDED Requirements

### Requirement: An initiative row shows its category

An initiative row SHALL show its board's **Category** when one is set, in both the tracked
Initiatives table and the linked Needs attention list. It SHALL NOT repeat the generic
**Initiative** type. When no category is set, no category badge is drawn.

#### Scenario: A category is set

- **WHEN** an initiative carries a Workstream category
- **THEN** its row shows the Workstream badge
