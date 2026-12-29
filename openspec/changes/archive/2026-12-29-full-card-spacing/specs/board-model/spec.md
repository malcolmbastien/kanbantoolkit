## RENAMED Requirements

- FROM: `### Requirement: Card faces keep 6px horizontal padding`
- TO: `### Requirement: Card faces keep tight horizontal padding`

## MODIFIED Requirements

### Requirement: A card's type is a soft-tint header strip under a 3px cap

On Full and Summary a typed card SHALL draw a 3px cap over a soft-tinted header strip: 26px at Full, 24px at Summary. The strip carries its icon (chosen or default) and bold uppercase name at the left in the type's wash, hairline and contrast-safe ink; the name MUST NOT truncate and MAY wrap. On Full its right holds one status pill and one priority square; Waiting on N stays on the parent row. Type None draws none; an initiative's category and dependency identities share the same cap and strip.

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
- **THEN** its header strip is 26px at Full and 24px at Summary
- **AND** the 3px cap and the 20px priority square stay the same
- **AND** the Summary header stays slightly tighter than Full

#### Scenario: A type None card and an initiative

- **WHEN** a card has type None, or an initiative has no category
- **THEN** no cap or tinted strip is drawn
- **WHEN** an initiative wears a category
- **THEN** its category uses the same cap and header strip and wraps its name rather than truncating

#### Scenario: External dependency cards

- **WHEN** an external dependency card with a type or category is drawn at Full or Summary
- **THEN** its identity is the same cap and soft-tinted header strip

### Requirement: Card body and footer spacing is compact

On **Full** a card body SHALL use 4px top and bottom padding with a 2px vertical gap between its rows. Its blocker callout SHALL use 4px vertical padding; footer and exit-criteria sections SHALL use 2px top and bottom padding, and a checklist row SHALL use 1px vertical padding. On **Summary** the title row SHALL use 4px top and bottom padding. Wide initiative cards at Full SHALL use the same tight body and footer spacing.

#### Scenario: A Full card

- **WHEN** a Full card is drawn
- **THEN** its body has 4px top and bottom padding and a 2px vertical gap
- **AND** its footer uses 2px top and bottom padding
- **AND** its blocker callout uses 4px vertical padding

#### Scenario: An exit-criteria section

- **WHEN** a Full card shows its exit-criteria checklist
- **THEN** the section has 2px top and bottom padding
- **AND** each checklist row has 1px top and bottom padding

#### Scenario: A Summary card title

- **WHEN** a card is drawn at Summary
- **THEN** its title row has 4px top and bottom padding
- **AND** the title sits higher between the header strip and the footer than a Full title

#### Scenario: A wide initiative at Full

- **WHEN** a wide initiative card is drawn at Full
- **THEN** its body and footer use the same tight spacing as a regular Full card

### Requirement: Card faces keep tight horizontal padding

Full cards SHALL use 4px left and right padding for the type or category header strip, body, footer and exit-criteria checklist. Summary cards, Compact rows and external dependency card bodies SHALL use 6px left and right padding, with a Compact row's left accent replacing the leading inset where present. A card's type label, priority marks, title and details SHALL align to the same edge.

#### Scenario: A Full card's sides

- **WHEN** a Full card is drawn
- **THEN** its header strip, body, footer and exit-criteria checklist use 4px left and right padding
- **AND** its type label and priority mark sit 4px from the card's sides

#### Scenario: A Summary card's sides

- **WHEN** a Summary card is drawn
- **THEN** its title row, progress row and footer use 6px left and right padding

#### Scenario: An external dependency card's sides

- **WHEN** an external dependency card is drawn at Full or Summary
- **THEN** its header strip and body use 6px left and right padding

#### Scenario: A plain Compact row's leading edge

- **WHEN** a Compact card without a left accent is drawn
- **THEN** its leading and trailing padding are 6px
