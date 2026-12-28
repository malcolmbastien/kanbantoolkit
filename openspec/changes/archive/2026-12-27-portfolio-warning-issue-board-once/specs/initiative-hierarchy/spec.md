## MODIFIED Requirements

### Requirement: Work below with warnings rows align and stay compact

Expanded **Work below with warnings** rows SHALL align warning labels, issue titles, any board
origin column and **Open in board** links in columns and stay compact. When every issue shares one
origin board, that board SHALL appear once in the section heading only when it differs from the
mapped initiative's origin; rows SHALL NOT repeat it. When issues span several boards, each row
SHALL carry its board-origin column. Headings and issue titles SHALL be body size; chips, origins
and actions SHALL be meta size.

#### Scenario: Reading several warning issue rows

- **WHEN** a person expands an initiative whose issues carry different numbers of warning labels
- **THEN** issue titles share a left edge, Open in board links end at the same right edge, and each issue row stays one compact line
- **AND** a shared issue board appears once in the section heading when it differs from the mapped initiative's origin, or not at all when it matches

#### Scenario: Issues on several boards

- **WHEN** an expanded initiative's warning issues live on different boards
- **THEN** each issue row carries its board-origin column and the section heading names no single board

#### Scenario: Reading the warning card type

- **WHEN** a person reads the expanded Work below with warnings card
- **THEN** issue titles and headings read at body size, and chips, origins and action links read at meta size
