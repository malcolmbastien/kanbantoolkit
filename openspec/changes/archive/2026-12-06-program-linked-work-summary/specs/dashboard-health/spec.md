## Purpose

Defines the dashboard's reading of a board's initiatives: status, progress, attention and health.

## ADDED Requirements

### Requirement: A program dashboard summarises linked work

A program dashboard SHALL show a **Linked work** card for each active board the program links. Each card SHALL name the board, show its initiatives' derived status counts, how many are open, and how many carry at least one attention signal. Choosing a card SHALL open that board.

#### Scenario: A program links team boards

- **WHEN** a person opens a program board's dashboard
- **THEN** Linked work has one card per linked board
- **AND** each card shows that board's open initiatives, status counts and attention count
- **AND** choosing a card opens the board

#### Scenario: A linked board has no initiatives

- **WHEN** a linked board has no initiatives
- **THEN** its card says it has none rather than inventing work

### Requirement: An initiative row shows its kind

An initiative row SHALL show its board's **Kind** when one is set, in both the tracked Initiatives table and the linked Needs attention list. It SHALL NOT repeat the generic **Initiative** type. When no Kind is set, no Kind badge is drawn.

#### Scenario: A kind is set

- **WHEN** an initiative carries a Workstream kind
- **THEN** its row shows the Workstream badge

#### Scenario: No kind is set

- **WHEN** an initiative has no kind
- **THEN** its row draws no Kind badge
- **AND** the section and, for linked work, the board name distinguish it
