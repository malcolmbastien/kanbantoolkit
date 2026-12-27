# Proposal

## Why

The detailed Progress card added to the focused objective pane was not wanted. Undo that display
and return the objective's progress summary to the Objectives rail card, leaving static objective
information directly followed by mapped initiatives in the focused detail.

## What Changes

- Remove the detailed **Progress** card from the focused objective detail.
- Restore the full-width segmented stage progress bar on the Objectives rail card, with its
  `percent% · done/total done` reading and initiative-count pill.
- Update tests, guides, AGENTS and the spec; archive and validate.

Out of scope: mapped initiative rows, warning counts, objective detail static information or the
period summary.
