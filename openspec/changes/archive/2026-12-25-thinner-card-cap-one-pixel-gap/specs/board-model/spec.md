## RENAMED Requirements

- FROM: `### Requirement: A card's type is a soft-tint header strip under a 4px cap`
- TO: `### Requirement: A card's type is a soft-tint header strip under a 3px cap`

## MODIFIED Requirements

### Requirement: A card's type is a soft-tint header strip under a 3px cap

On Full and Summary a typed card SHALL draw a 3px cap above a soft-tinted header strip: 28px at Full, 24px at Summary. The strip carries its icon when present and bold uppercase name at the left in the type's wash, hairline and contrast-safe ink; the name MUST NOT truncate and MAY wrap. On Full one status pill and one priority square sit right; Waiting on N sits on the parent row in the body. Type None and kindless initiatives draw none; initiative kinds and dependency identities share it.

#### Scenario: The seeded card types

- **WHEN** User Story, Task, Bug and Spike cards are drawn at Full in the light theme
- **THEN** User Story has cap `#0284c7`, strip `#f0f9ff`, hairline `#e0f2fe`, text `#0c4a6e` and icon `#0369a1`
- **AND** Task has cap `#64748b`, strip `#f2f6fa`, hairline `#e2e8f0` and text/icon `#334155`
- **AND** Bug has cap `#e11d48`, strip `#fff1f2`, hairline `#ffe4e6`, text `#881337` and icon `#be123c`
- **AND** Spike has cap `#d97706`, strip `#fffbeb`, hairline `#fef3c7`, text `#78350f` and icon `#b45309`

#### Scenario: A card with several warning badges

- **WHEN** a Full card with a type carries several warnings and waits on other work
- **THEN** its full type name sits in the header strip and is not clipped or ellipsized
- **AND** the strip's right holds at most one status pill and the priority square
- **AND** any further warnings sit in a secondary row in the body
- **AND** `Waiting on N` sits on the parent row in the body, not in the strip

#### Scenario: Header heights at Full and Summary

- **WHEN** the same typed card is shown at Full and then at Summary
- **THEN** its header strip is 28px at Full and 24px at Summary
- **AND** the 3px cap and the 20px priority square stay the same
- **AND** the Summary header is visibly tighter than Full

#### Scenario: A type None card and an initiative

- **WHEN** a card has type None, or an initiative has no kind
- **THEN** no cap or tinted strip is drawn
- **WHEN** an initiative wears a kind
- **THEN** its kind uses the same cap and header strip and wraps its name rather than truncating

#### Scenario: External dependency cards

- **WHEN** an external dependency card with a type or kind is drawn at Full or Summary
- **THEN** its identity is the same cap and soft-tinted header strip
- **AND** Compact keeps the left edge and Mini keeps the coloured tile

### Requirement: A blocked card wears the rose surface with a stronger header

On a blocked card, the blocked state SHALL own the rose palette: a solid-rose-700 3px cap, rose-100 header strip, and rose-800 type/kind icon and label ink, while keeping the type/kind glyph and name visible. The card, body, footer and exit criteria use rose-50, with rose-200 hairlines and priority border, rose-300 outer border, rose-100 callout and a solid rose **Blocked** pill. Compact keeps its blocked accent; Mini keeps its type tile and rose marker.

#### Scenario: A blocked card

- **WHEN** a typed card is blocked at Full or Summary
- **THEN** its whole surface, body, footer and exit-criteria section are rose-50
- **AND** its header strip and blocker callout are rose-100 with hairline rose-200
- **AND** its 3px cap is solid-rose-700 and its type icon and label ink are rose-800
- **AND** its type name and icon glyph remain visible
- **AND** its priority-square border is rose-200 when the priority square is shown
- **AND** its outer border is rose-300 and its Blocked pill is solid rose
- **AND** no other warning is drawn on the card

#### Scenario: Blocked at Compact or Mini

- **WHEN** a blocked card is drawn at Compact
- **THEN** its row uses the rose-50 surface and its left accent is rose-200 with a rose-300 divider, 4px solid-rose-700 cap and rose-800 Ban glyph
- **AND** the blocked accent replaces the type/kind accent and its icon
- **AND** no separate Blocked pill is drawn, while the accessible name and hover reading keep Blocked, the reason and the type/kind name
- **WHEN** a blocked card is drawn at Mini
- **THEN** the tile keeps its type colour and rose marker

#### Scenario: An unblocked card

- **WHEN** a typed card is not blocked
- **THEN** its header strip and card surface keep their normal type and surface colours
- **AND** its outer border is slate-200

### Requirement: A selected card is unmistakable on the board

A selected card SHALL wear a layered indigo frame drawn above its header and footer inside the card, with a 1px surface band inside it that clears the 3px type cap, a faint indigo wash and a deeper shadow. A small indigo check SHALL sit in the right cluster of its type/kind header strip ahead of the status and priority marks without shifting them. The frame SHALL stay inside the card, distinct from multi-select, focus and drop-target rings.

#### Scenario: Selecting a typed card

- **WHEN** a person selects a regular Full or Summary card
- **THEN** the layered indigo frame overlays the header, body and footer without being cut off
- **AND** the 1px surface band clears the 3px type cap so no sliver of its colour remains above the frame
- **AND** the small indigo check sits before the header's status and priority marks without moving the type icon or label

#### Scenario: Another card selection state

- **WHEN** a card is boundary-highlighted, part of a multi-select group or a drop target
- **THEN** its existing slate outline, multi-select outline or drop-target ring is unchanged
