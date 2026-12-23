## RENAMED Requirements

- FROM: `### Requirement: Create actions pair a plus with what they make`
- TO: `### Requirement: Create actions lead with a prominent plus`

## MODIFIED Requirements

### Requirement: Create actions lead with a prominent plus

On the wide secondary bar, the **Card** and **Initiative** create actions SHALL each lead with a
prominent plus icon (`14px`, `2.5` stroke) as the add cue. Their visible words SHALL name what is
added, with no separate subject glyph, and their accessible names and 24px height SHALL stay
unchanged.

#### Scenario: The create actions on a wide board

- **WHEN** a team board is drawn on a wide window
- **THEN** the Card action shows a 14px plus with a 2.5 stroke and the word Card
- **AND** the Initiative action shows a 14px plus with a 2.5 stroke and the word Initiative
- **AND** neither action draws a separate card or lightbulb glyph
- **AND** both buttons keep their accessible names and shared 24px height
