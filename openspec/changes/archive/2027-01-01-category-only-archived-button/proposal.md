# Proposal

## Why

The Workspace Home **Archived** button appears on All boards and label views as a workspace-wide
reading. Archived boards belong under a category, so the control should only appear inside a
category selection.

## What Changes

- Show the **Archived** button only while a category, including General, is selected.
- Scope archived browsing and its count to that category and band; the button becomes **Back to
  <category>** while archived boards are shown.
- Hide archived boards and any archived control on All boards and label views.
- Update the spec, guides, built-in manual and browser test.

## Capabilities

### Modified Capabilities

- `board-home`: archived boards are browsed only from a selected category's Archived button.

## Out of Scope

- Changing archived-board read-only rules, unarchiving, or the per-board Archive action.
- Adding archived icons back to category rows in the rail.
