# Proposal

## Why

The commitment action in an option's context menu was a flat action that opened a modal picker,
unlike the menu's other nested choices. The top bar also carried an **End-to-end** view that is
not needed right now, taking space from the views people use every day.

## What Changes

- **Commit is a nested context-menu item.** In an option's context menu, **Commit to** opens a
  destination submenu listing the board's delivery flows, the same way Move, Priority, Type and
  the other nested actions work. On a handheld screen it opens as a nested sheet page. Choosing a
  destination commits the option; refusals stay in the menu flow and announce why.
- **End-to-end leaves the board navigation.** The top bar and phone view controls no longer list
  **End-to-end**. The read-only composition remains reachable only by an explicit
  `view=end-to-end` link for now.
- **Native committed views only.** Discovery and Delivery remain the board views in navigation.

## Capabilities

### Modified Capabilities

- `discovery-flow`: board navigation lists Discovery and Delivery but not End-to-end; an option's
  context menu commits through a nested destination menu.

## Impact

Affected areas: `CardMenu`, `boardViews`, discovery keyboard/phone e2e specs, discovery view docs
and site copy. The underlying discovery/commitment rules and the read-only End-to-end component do
not change.
