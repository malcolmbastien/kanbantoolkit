## RENAMED Requirements

- FROM: `### Requirement: A card's type is a top band, never a header chip`
- TO: `### Requirement: A card's type is a soft-tint header strip under a 4px cap`
- FROM: `### Requirement: A Full card's tags sit at the left of its footer band`
- TO: `### Requirement: A Full card's tags sit at the left of its meta row`

## ADDED Requirements

### Requirement: A blocked card keeps its type channel and a white body

On a card blocked and not complete, the 4px type cap and soft-tint strip SHALL keep the card's type
colours. The outer border SHALL shift to rose-300 (`#fda4af`) and the header hairline to rose-200
(`#fecdd3`), while the card body and footer stay white. The rose wash SHALL be confined to the
**Blocked** pill and the blocker callout (rose-50 fill, rose-200 border), whose reason is meta step.

#### Scenario: A blocked card

- **WHEN** a typed card is blocked
- **THEN** its cap and header strip keep their type colours
- **AND** its outer border is rose-300 and its header hairline rose-200
- **AND** its body and footer stay white, with the rose wash confined to the Blocked pill and the rose-50 blocker callout
- **AND** no other warning is drawn on the card

#### Scenario: An unblocked card

- **WHEN** a typed card is not blocked
- **THEN** its outer border is slate-200
- **AND** its body is white with a slate-100 hairline above the footer

## MODIFIED Requirements

### Requirement: A card type may carry an icon beside its name

A card type SHALL be a label and a colour, and MAY carry one icon from the app's curated set. When set, the icon SHALL stand beside the type's name in the type menu and in the header strip's icon tone on a card face. When absent or not recognised, nothing SHALL be drawn in its place. The icon SHALL be a label only: it SHALL NOT affect columns, status, rollup, WIP, filters or metrics. The built-in None type SHALL never carry one.

#### Scenario: A bug beside its name

- **WHEN** the Bug type carries the bug icon
- **THEN** a bug card's face shows the icon beside **BUG** in the strip's icon tone
- **AND** the drawer's type menu shows the same icon beside **Bug**

#### Scenario: No icon, no mark

- **WHEN** a type carries no icon
- **THEN** its header strip and menu row read exactly as before, only its name and colour

#### Scenario: The icon is chosen where the type is

- **WHEN** a person edits a card type in Board settings, on the Cards tab
- **THEN** they can pick an icon or clear it to none, beside the name and colour

### Requirement: A card's type is a soft-tint header strip under a 4px cap

On **Full** and **Summary** a typed card SHALL draw a 4px cap above a soft-tinted header strip
carrying its icon when present and its bold uppercase name at the left, in the type's wash,
hairline and contrast-safe tones. The name SHALL NOT truncate; it MAY wrap. On **Full**, at most
one status pill and one priority square sit on the strip's right, and Waiting on N sits on the
parent row in the body. Type None draws no strip. Initiative kinds and dependency identities share
the header.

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

#### Scenario: A type None card and an initiative

- **WHEN** a card has type None, or an initiative has no kind
- **THEN** no cap or tinted strip is drawn
- **WHEN** an initiative wears a kind
- **THEN** its kind uses the same cap and header strip and wraps its name rather than truncating

#### Scenario: External dependency cards

- **WHEN** an external dependency card with a type or kind is drawn at Full or Summary
- **THEN** its identity is the same cap and soft-tinted header strip
- **AND** Compact keeps the left edge and Mini keeps the coloured tile

### Requirement: Card titles lead the card face

At **Full** detail a card's title SHALL use the title type step (15 px, 16 px on a phone), on cards
and initiative cards alike. At **Summary**, **Compact** and the **Mini** hover layer the title SHALL
use body scale (13 px, 15 px on a phone). The title SHALL remain the largest text on the card face,
and existing wrapping and truncation rules SHALL stay unchanged.

#### Scenario: A Full card

- **WHEN** a board is drawn at Full detail
- **THEN** the card title's font size is 15 px on a wide window
- **AND** the header strip's type label remains smaller than the title

#### Scenario: Summary and Compact

- **WHEN** the board is drawn at Summary or Compact detail
- **THEN** the card title's font size is 13 px

### Requirement: A card's priority mark is legible at a glance

A card's priority SHALL be a bold chevron with a strong tone: Urgent rose, High amber, Medium sky
and Low slate, at the seventh step of its hue. At Full, Summary, the Mini hover layer and pip
previews the icon SHALL be 16px at stroke width 2.75; at Full and Summary it sits in a 20px white
square with a 1px border matching the header tint. Mini draws no mark. The mark keeps its
accessible name and title and changes no field, status, rollup, WIP or filter.

#### Scenario: A High card at Full or Summary

- **WHEN** a High-priority card is drawn at Full or Summary detail
- **THEN** its priority icon is 16px with a 2.75 stroke in the stronger amber tone
- **AND** it sits in a 20px square bordered by the header tint
- **AND** its accessible name reads `Priority: High`

#### Scenario: A priority card at Mini

- **WHEN** a priority card is drawn at Mini detail
- **THEN** its tile draws no priority mark
- **AND** its hover reading shows the 16px priority mark

#### Scenario: Every priority has a stronger tone

- **WHEN** cards carry Urgent, Medium and Low priority
- **THEN** their marks use the 700-step rose, sky and slate tones respectively

### Requirement: An initiative keeps its people in the foot beneath the progress reading

At **Summary** and **Full** detail an initiative card SHALL show its assigned people in the footer
band beneath the progress bar and percentage. When people are the only content in that footer, the
band SHALL still be drawn. People SHALL appear once, in the footer, and never on the progress row.
A regular Full card SHALL show its people in the body meta row with its tags and sub-task progress.

#### Scenario: An initiative at Full

- **WHEN** an initiative card with people and a progress reading is shown at **Full**
- **THEN** its people sit in the footer band below the progress bar and percentage
- **AND** the progress row does not repeat them

#### Scenario: An initiative at Summary

- **WHEN** the same initiative is shown at **Summary**
- **THEN** its people sit in the footer band below the progress bar and percentage
- **AND** the progress row does not repeat them

#### Scenario: People are the only footer content

- **WHEN** an initiative has people but no due date, link, Done stamp or other footer content
- **THEN** the footer band is still drawn and holds the people

#### Scenario: A regular Full card

- **WHEN** a regular Full card has assignees
- **THEN** its people sit in the body meta row, not in the footer

### Requirement: A Full card's tags sit at the left of its meta row

At **Full**, a regular card's tags SHALL sit at the left of its body meta row beside sub-task
progress, with assignees at the right; tags alone still draw the row. A wide initiative's tags SHALL
sit at the left of its footer band beneath progress. Tags appear once on the face; Summary shows
none.

#### Scenario: A card with tags and other foot facts

- **WHEN** a regular Full card carries tags, sub-task progress and people
- **THEN** its tags sit first on the left of the body meta row with the progress pill
- **AND** the people sit on the right of that row
- **AND** the tags appear nowhere else on the card face

#### Scenario: Tags are the only footer content

- **WHEN** a regular Full card carries tags and no progress or people
- **THEN** the body meta row is still drawn and holds the tags at its left

#### Scenario: A wide initiative with tags

- **WHEN** an initiative card carrying tags is shown at Full
- **THEN** its tags sit at the left of the footer band beneath its progress reading
