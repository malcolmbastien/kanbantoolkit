## ADDED Requirements

### Requirement: Relationships omits supplementary helper copy

In the drawer's **Relationships** tab, planned dates, dependencies and card mentions SHALL show
only their headings, counts and records. They SHALL NOT include explanatory paragraphs or
instructional empty text about target windows, due dates, links not blocking, how waiting links
are made, typing `#`, or mentions being context. An empty relationship group SHALL read **Nothing.**

#### Scenario: Planned dates

- **WHEN** a person opens Relationships for an initiative with planned dates
- **THEN** the planned and actual date rows are shown without an explanatory paragraph below them

#### Scenario: Empty dependencies and mentions

- **WHEN** an item has no dependencies or card mentions
- **THEN** each empty group shows **Nothing.**
- **AND** no disclaimer or instruction sentence is drawn beneath the groups
