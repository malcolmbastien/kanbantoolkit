## ADDED Requirements

### Requirement: The drawer Overview leads with the parent card

When an item has a parent, its side drawer's **Overview** tab SHALL place the compact **Parent**
card above the main properties card with the fields and controls, and below any warnings heading
the tab. Choosing the parent card SHALL open **Relationships** as before.

#### Scenario: Opening Overview for a child item

- **WHEN** a person opens Overview for a card or nested initiative with a parent
- **THEN** the compact Parent card stands above the main properties card
- **AND** choosing it opens Relationships
