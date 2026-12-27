## ADDED Requirements

### Requirement: Issues with warnings rows align and stay compact

Expanded **Issues with warnings** rows SHALL align their warning labels, issue titles, board
origins and **Open in board** links in columns at wide widths, independent of how many warning
labels an issue carries, and SHALL stay compact rather than stretching each row vertically.

#### Scenario: Reading several warning issue rows

- **WHEN** a person expands an initiative whose specific issues carry different numbers of warning labels
- **THEN** every issue title starts at the same left edge, and the board origin and Open in board columns end at the same right edge
- **AND** each issue row stays one compact line
