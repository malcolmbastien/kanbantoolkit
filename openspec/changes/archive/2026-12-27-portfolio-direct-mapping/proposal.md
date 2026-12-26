# Proposal

## Why

A portfolio board is read through its objectives and the initiatives mapped to them, but in normal
reading mode an editor could only open initiative drawers; mapping was hidden behind **Edit
objectives**. The board felt inert, and an initiative missing from the picker because it has a
parent gave no explanation.

## What Changes

- With `objective.write`, show **Map an initiative** directly on each portfolio objective in read
  mode and let the same list remove an existing mapping. Edit objectives keeps objective, period,
  key-result and ordering authoring and its detailed mapped-initiative view.
- Keep parent decomposition untouched on the portfolio: the picker only selects active root
  initiatives, never sets or clears a parent, and does not alter parent relationships.
- Explain eligibility in the picker. A search matching a nested initiative shows it disabled with
  **Nested under <top-level initiative> — map <top-level initiative> instead**; archived and
  already-mapped matches are disabled with their reason; the note says nested initiatives inherit
  their parent’s objective.
- Keep attribution across reloads on an instance through the session workspace route for the
  existing map/unmap operation. A refused or unreachable write puts the local edge back and says
  why, and decomposition edges remain untouched.
- Update browser coverage, guides and the initiative-hierarchy and sync specs.

Out of scope: editing parents on a portfolio, changing mapping to multiple objectives, or adding
other portfolio authoring controls to read mode.

## Capabilities

### Modified Capabilities

- `initiative-hierarchy`: portfolio objectives directly map and unmap eligible root initiatives and
  explain ineligible candidates.
- `sync`: objective attribution changes are sent to the instance and survive a reload, with a
  refusal restoring the local choice.
