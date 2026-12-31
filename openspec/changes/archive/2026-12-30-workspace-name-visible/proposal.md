# Proposal

## Why

Renaming the workspace in Workspace settings saved a value that the interface barely showed, leaving
administrators unsure where the change took effect.

## What Changes

- Expose the workspace name to the client from the auth-provider response.
- Show it in the wide and phone top bars, the instance sign-in surface and the browser title suffix,
  falling back to **Kanban Toolkit** only on the browser-only demo.
- Save a workspace rename to both workspace records and update the shell and title immediately
  without re-importing the account workspace.

## Capabilities

### Modified Capabilities

- `board-home`: the workspace name is visible and follows a rename in the shell and page title.

## Out of Scope

- Renaming boards, people, or the product brand on static demos.
