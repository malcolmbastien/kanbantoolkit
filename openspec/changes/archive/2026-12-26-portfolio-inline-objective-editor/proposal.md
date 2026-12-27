# Proposal

## Why

The master-detail inspector's left **Objectives** rail now shows every objective's health,
progress and mapped-initiative count, and the focused panel shows its key results and status list.
The separate **Portfolio at a glance** table duplicates the rail, and the full-screen **Edit
objectives** dialog hides the period summary and rail just to edit objective fields. A portfolio
should read and edit in one main-board surface.

## What Changes

- Remove the **Portfolio at a glance** table (`PortfolioHeatmap`) from the portfolio board; the
  period summary and master-detail inspector are the whole read surface.
- Move **Edit objectives** back into the main board UI as a draft: keep the period summary, its
  period picker and the **Objectives** rail visible, replace the secondary-bar actions with Save /
  Cancel, add the **Add objective** bar for the selected period, and show the selected objective's
  name, description, key results, ordering, delete and period move/copy controls in the focused
  panel with plain form chrome.
- Remove the separate full-screen editor dialog and its screen; hide the Periods action and reading
  readings/mapping/status controls while editing.
- Update browser coverage, guides, AGENTS and the initiative-hierarchy spec; archive and validate.

Out of scope: changing objective data rules, period records, health calculations, mapping
behaviour, or the Periods window.
