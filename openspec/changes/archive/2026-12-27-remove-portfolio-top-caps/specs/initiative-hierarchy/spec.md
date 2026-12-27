## REMOVED Requirements

### Requirement: Portfolio surfaces use Soft Tint and Cap headers

**Reason**: The portfolio board's period summary and objective detail no longer draw top accent caps.

**Migration**: Replaced by **Portfolio surfaces carry no top accent caps** below.

## ADDED Requirements

### Requirement: Portfolio surfaces carry no top accent caps

The read-mode focused objective detail card and the read-mode period summary SHALL carry no top
accent cap. They keep their tinted surfaces inside a uniform 1px border with no left-edge accent.
Rail entries stay quiet compact cards, and Edit objectives fields keep plain form chrome.

#### Scenario: Reading portfolio surfaces

- **WHEN** a person opens a portfolio board
- **THEN** neither the focused detail card nor the period summary draws a top accent cap
- **AND** each has the same 1px hairline on all edges with no left accent stripe
- **AND** rail entries and Edit objectives fields draw no card header

#### Scenario: Editing objectives

- **WHEN** a writer opens Edit objectives
- **THEN** the period summary keeps its uniform border with no top cap
- **AND** the objective fields show plain form chrome with no card header
