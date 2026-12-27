# Proposal

## Why

Objectives show a lifecycle status such as **Active** or **Archived**, but there was no place for a
writer to change it. The status belongs with the other editable objective fields in **Edit
objectives**, part of the same Save/Cancel draft.

## What Changes

- Restore the `ObjectiveStatusPicker` in the editing objective card under a **Status** label,
  offering Draft, Active, Archived and Cancelled with their status colours.
- Changing the status updates the objective draft; Cancel discards it and Save commits it.
- Update browser coverage, guides, AGENTS and the spec; archive and validate.

Out of scope: changing the status lifecycle vocabulary, read-mode status chips, or editing fields
outside Edit objectives.
