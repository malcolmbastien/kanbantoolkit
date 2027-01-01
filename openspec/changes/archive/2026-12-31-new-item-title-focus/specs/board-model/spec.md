## ADDED Requirements

### Requirement: New items open with their name field focused

Every new card, initiative or option SHALL open in the drawer with its Title field focused and its
placeholder selected, so typing immediately replaces it. This SHALL hold whether the item was made
from a column footer, the secondary bar or Discovery, and when the new item replaces another open
card drawer.

#### Scenario: Making a new item while a drawer is open

- **WHEN** a person clicks Card, Initiative, Add card, Add initiative, Add option or Option while another card drawer is open
- **THEN** the new item opens in the drawer with its Title field focused
- **AND** typing replaces the placeholder name
