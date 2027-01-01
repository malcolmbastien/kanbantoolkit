# Proposal

## Why

Title and description edits save live, but once focused there was no clear way for a reader to
finish: they had to guess that clicking elsewhere or closing the drawer committed the edit.

## What Changes

- Show a **Done** control beside the title while it is focused.
- Show a **Done** control at the right of the description toolbar while it is focused.
- Add Enter as the title finish gesture and Ctrl/Cmd+Enter as the description finish gesture.

## Capabilities

### Added Capabilities

- `board-model`: drawer title and description edits offer explicit finish controls.

## Out of Scope

- Changing live saving, history logging, or other drawer fields.
