## MODIFIED Requirements

### Requirement: A card's type is a soft-tint header strip under a 3px cap

On Full and Summary a typed card SHALL draw a 3px cap over a soft-tinted header strip: 24px at
Full and 22px at Summary. The strip carries its icon and bold uppercase name at the left in the
type's wash, hairline and contrast-safe ink; the name MUST NOT truncate and MAY wrap. On Full its
right holds one status pill and one priority square; Waiting on N stays on the parent row. Type
None draws none; a lone priority on a type None Full card joins the title row.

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
- **THEN** its header strip is 24px at Full and 22px at Summary
- **AND** the 3px cap, 15px icon, label typography and 20px priority square stay the same
- **AND** the Summary header stays slightly tighter than Full

#### Scenario: A type None card and an initiative

- **WHEN** a card has type None, or an initiative has no category
- **THEN** no cap or tinted strip is drawn
- **WHEN** a type None Full card has only priority as a top-right mark
- **THEN** the priority square sits at the top-right of the title row and no empty header strip is drawn
- **WHEN** a type None Full card also has a status mark such as Blocked or Unowned
- **THEN** a bare header row holds the status and priority
- **WHEN** an initiative wears a category
- **THEN** its category uses the same cap and header strip and wraps its name rather than truncating

#### Scenario: External dependency cards

- **WHEN** an external dependency card with a type or category is drawn at Full or Summary
- **THEN** its identity is the same cap and soft-tinted header strip
