# Proposal

## Why

Workspace page titles (Workspace Home, categories, labels, archived boards, Today, Files and
Workspace settings) used the same 18px heading step as section headings and dashboard figures, so
the page did not have a clear visual lead.

## What Changes

- Add a `display` type step (24px) above `heading` in the shared type scale, with the same dark and
  phone scaling rules.
- Use `text-display` for every `WorkspaceTitle` page title and scale its icon tile to match, so the
  page title is the largest text on the page.
- Update docs, AGENTS, unit coverage for the type scale and browser coverage for title hierarchy.

## Capabilities

### Modified Capabilities

- `board-home`: workspace page titles use the largest display type step on the page.

## Out of Scope

- Changing board or view content headings outside the shared workspace title component.
- Changing type sizes for card content, controls or data cells.
