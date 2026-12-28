## MODIFIED Requirements

### Requirement: Work below with warnings rows align and stay compact

Expanded **Work below with warnings** rows SHALL align warning labels, issue titles and any origin column and stay compact. Each title SHALL link to its origin board, with no separate Open in board action. A shared origin appears once in the section heading only when different from the mapped initiative's origin; mixed-board rows keep a per-row origin. Headings and titles are body size; chips and origins meta. Coarse-pointer issue links SHALL be at least 24px tall.

#### Scenario: Reading several warning issue rows

- **WHEN** a person expands an initiative whose issues carry different numbers of warning labels
- **THEN** issue titles share a left edge and each issue row stays one compact line
- **AND** each title is the link to its origin board, with no separate Open in board action
- **AND** a shared issue board appears once in the section heading when it differs from the mapped initiative's origin, or not at all when it matches

#### Scenario: Issues on several boards

- **WHEN** an expanded initiative's warning issues live on different boards
- **THEN** each issue row carries its board-origin column and the section heading names no single board

#### Scenario: Reading the warning card type

- **WHEN** a person reads the expanded Work below with warnings card
- **THEN** issue titles and headings read at body size, and chips and origins read at meta size

#### Scenario: Warning links on a phone

- **WHEN** a person reads an expanded warning row on a coarse pointer
- **THEN** each issue link is at least 24px tall
