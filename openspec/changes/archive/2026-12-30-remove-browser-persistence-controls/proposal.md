# Proposal

## Why

Workspace data exposed the browser's storage-persistence status and a manual "Ask the browser to keep
it" action. The technical "May evict" and "Not requested" readings unsettled people and the manual
action mostly cannot overcome browser gesture rules; export, import and server-side storage already
cover keeping the workspace safe.

## What Changes

- Remove the Persistence tile and **Ask the browser to keep it** control from Workspace data.
- Keep the browser's Storage used and Quota figures in a two-column row, and keep export/import.
- Remove the unused browser-persistence request/status state from the storage layer.

## Capabilities

### Modified Capabilities

- `board-home`: Workspace data shows storage used, quota, import and export without browser
  persistence status or controls.

## Out of Scope

- Storage failure banners, snapshots, export/import behavior or server backups.
