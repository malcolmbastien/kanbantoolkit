# Proposal

## Why

A Full card's **Links (N)** dependency rows currently rely on native browser `title` tooltips,
which only repeat the linked title, stage and blocked state. A reader wants a richer reading of
the referenced card before opening it.

## What Changes

- Replace the dependency row's native tooltip with a rich hover preview of the linked card.
- Read the linked card's type or category, priority, blocked reason, people, deadline, tags,
  status, board and column in that preview; it closes on leave, scroll or resize.
- Keep the action's accessible label and remove native `title` text from the row and its blocked
  badge.
- Carry the linked card's preview facts on the board model and cover the preview in component and
  browser tests.

## Capabilities

### Modified Capabilities

- `board-model`: Full-card dependency link rows show a rich preview of the linked card.

## Out of Scope

- Changing the drawer's Relationships tab, child pips or Mini hover cards.
- Adding dependency warnings or editing controls to the preview.
