# Proposal

## Why

Edit layout still showed an editable workflow header as two separate controls: a dashed appearance
button on the mark and a second dashed rename button on the name. Editing name, colour and icon
belongs in one control rather than asking the reader to learn two independent affordances.

## What Changes

- Turn an editable workflow's mark and name into one outlined edit control with a single pencil cue.
- Open one popup containing the Name field, the eighteen colour presets and the icon choices; Name
  commits on Enter or blur while colour/icon apply immediately, and the popup stays open across
  choices until Escape/outside/scroll/resize.
- Remove the separate inline flow-name rename button in Edit layout. Fixed-name bands (program
  standard headings and linked bands) keep only the mark appearance trigger and no Name field.
- Update browser coverage, guides, AGENTS.md and the board-model spec.

Out of scope: vocabulary appearance controls in Board settings/templates, fixed-name band renaming
and workflow behavior.

## Capabilities

### Modified Capabilities

- `board-model`: Edit layout edits a workflow's name, colour and icon through one header control.
