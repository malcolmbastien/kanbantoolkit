## ADDED Requirements

### Requirement: The in-app Manual opens as a modal wiki

The app SHALL provide a built-in Manual modal opened from the top bar, phone More menu, account
menu and command palette. It SHALL dim and disable the screen behind a scrim and show a two-column
window: a searchable grouped index left, and the selected page with instructions, notes and images
right. Pages SHALL interlink as a wiki with a Back path; Escape, Close or the scrim SHALL close it
and return focus.

#### Scenario: Opening the manual

- **WHEN** a person opens the Manual from the top bar, phone More menu, account menu or command
  palette
- **THEN** a modal dialog named Manual opens over the dimmed screen with focus inside it
- **AND** the left index and right page columns are both visible on a wide window
- **AND** the screen behind the scrim does not take pointer or keyboard focus

#### Scenario: Reading and interlinking pages

- **WHEN** a person chooses an index entry or a wiki link inside a page
- **THEN** the right column shows that page with its title, summary, instructions and any image
- **AND** a Back control returns to the previous page

#### Scenario: Searching the index

- **WHEN** a person types in the index search field
- **THEN** the index narrows to matching topics and says when nothing matches
- **AND** choosing a matching topic opens its page while the search stays in place

#### Scenario: Closing the manual

- **WHEN** a person presses Escape or Close, or presses the dimmed scrim
- **THEN** the manual closes and focus returns to the control that opened it
- **AND** the app underneath is unchanged

#### Scenario: Narrow window

- **WHEN** the manual opens on a narrow phone window
- **THEN** it fills the screen without horizontal page overflow and the index and page remain
  reachable

### Requirement: Manual images and copy stay off the first download

The manual SHALL be a lazy-loaded surface. Its copy and product screenshots SHALL load only when
the manual opens; the screenshots SHALL come from this origin and SHALL carry alternative text and a
caption.

#### Scenario: First load does not fetch the manual

- **WHEN** a board opens without the manual being opened
- **THEN** the manual chunk and its images have not been requested
- **AND** opening the manual loads the chunk and shows each page's screenshot on demand
