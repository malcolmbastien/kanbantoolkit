# Proposal

## Why

On the workspace views the page title can be a built-in place (Workspace Home, Today, Files,
Workspace settings), an org category or a label. A matching icon beside the title makes that
distinction clear at a glance.

## What Changes

- Add a title icon tile beside every workspace page title: LayoutGrid for Workspace Home,
  LayoutTemplate for Templates, CalendarCheck for Today, Paperclip for Files, Settings for
  Workspace settings, Building2 for a category, FileText for Unfiled, and a Tag plus the label's
  colour dot for a label.
- Keep the icon in the same neutral title-mark tile and hide it from assistive technology, so the
  heading's accessible name remains the title text.

## Capabilities

### Modified Capabilities

- `board-home`: workspace page titles carry a place-kind icon.

## Out of Scope

- Changing rail icons or navigation.
- Changing how selections are chosen or stored.
