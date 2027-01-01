# Proposal

## Why

Sub-column header titles such as **Dev** and **Test** sit at the 11px micro size while the
top-level stage header above them is 12px, making the sub-column names too small to read
comfortably at a glance.

## What Changes

- Raise sub-column header titles from `text-micro` to `text-meta`.
- Raise top-level stage header names from `text-meta` to `text-body` so the column still steps up
  from its sub-columns, while workflow headers remain a clear title step above both.
- Keep edit-mode headers the same height and centred.

## Capabilities

### Modified Capabilities

- `board-model`: top-level column names use the body type step and sub-column names use the meta
  type step.

## Out of Scope

- Changing workflow header sizes, WIP pills, counts or card typography.
