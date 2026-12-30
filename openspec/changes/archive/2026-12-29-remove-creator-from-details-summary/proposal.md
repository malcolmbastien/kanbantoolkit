# Proposal

## Why

The collapsed **Details** summary shows the creator's name and avatar beside people. On a card
with nobody assigned, that name is the only person in the summary, so a reader can mistake the
creator for the card's assignee. The expanded properties grid already labels the read-only
**Created by** field clearly.

## What Changes

- Remove **Created by** from the collapsed **Details** summary in the card drawer.
- Keep the read-only **Created by** field in the expanded properties grid, where the creator and
  creation time remain readable.
- Leave the summary's other facts, the expanded fields, the drawer header, the activity log and the
  stored creator record unchanged.

Out of scope: changing who or what records the creator, exposing editing, or moving creator
information to another tab.

## Capabilities

### Modified Capabilities

- `board-model`: the collapsed Details summary no longer includes the creator; the expanded
  properties grid keeps the read-only creator record.
