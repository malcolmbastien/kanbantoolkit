# Proposal

## Why

A Full card's **Links** section listed satisfied and closed dependencies alongside active waits, so
it could stay visible and look like a live dependency when nothing was actually open. The green
**Depends on** accent also implied Done/success in a palette where green means finished work.

## What Changes

- Restrict card-face **Links** to open dependency links only, in both directions. When no open
  links touch a card, the section is not drawn; satisfied and closed links stay in the drawer.
- Give **Depends on** an amber accent (label, arrow mark, row edge) matching waiting/constraint
  semantics, keep **Waiting on this** indigo for inbound work, and use a rose row edge for a blocked
  linked item alongside its existing rose Blocked badge.
- Update board-model and card browser coverage, guides and the `dependencies` capability spec.

## Capabilities

### Modified Capabilities

- `dependencies`: card-face links show only open dependencies with contextual amber/indigo/rose accents.

## Out of Scope

- Removing satisfied or closed links from the Relationships drawer.
- Changing the boundary workflow, Work map dependency colours or link editing rules.
