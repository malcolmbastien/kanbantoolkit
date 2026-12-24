## MODIFIED Requirements

### Requirement: The board Search view groups its filters

The board Search view SHALL keep its filters in one labelled block: a header with **No filters**
or **Filters active** unless a saved filter matches, a Saved filters control, and **Clear filters**
when active; seven aligned fields for type, person, priority, tag, initiative, age and created;
then **Stage** and **Signals** groups. The header and phone **Filters** toggle SHALL NOT count
categories. On a phone the filters SHALL fold behind the toggle.

#### Scenario: Reading the filters on a wide window

- **WHEN** a person opens the board Search view
- **THEN** the seven fields share one aligned row of equal width
- **AND** Stage and Signals appear as separate labelled groups below them
- **AND** the header says **No filters**

#### Scenario: Narrowing the results

- **WHEN** a person chooses a filter without matching a saved set
- **THEN** the header says **Filters active** and offers **Clear filters**
- **AND** clearing them restores **No filters** and removes the clear control

#### Scenario: Applying a saved filter

- **WHEN** a person applies a saved filter in Search
- **THEN** the header does not draw a separate saved-filter status
- **AND** the phone Filters toggle names it while the filter block is closed

#### Scenario: On a phone

- **WHEN** the Search view opens on a phone
- **THEN** the filter block stays behind the **Filters** toggle until it is opened

## ADDED Requirements

### Requirement: The Search saved-filter control names the active saved filter

When a saved filter matches the active Search filters, the Saved filters control SHALL show its
name in place of **Saved filters** (truncated with the full name in a title), and the header SHALL
NOT show a separate saved-filter status label. The phone Filters toggle SHALL name the active saved
filter while the block is closed.

#### Scenario: A saved filter is applied

- **WHEN** a person applies a saved filter in Search
- **THEN** the Saved filters control shows that filter's name
- **AND** the phone Filters toggle names it while the filter block is closed
