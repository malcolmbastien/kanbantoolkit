# Proposal

## Why

The drawer's **External link** field still wraps two inputs and a clear button in a `<label>`. As
with the People and Tags fields fixed previously, a label forwards a press on its non-interactive
text or space to its first control, and a label around several controls is not valid semantics.

## What Changes

- Render the **External link** field as a plain control group (`Field bare`) while its inputs keep
  their accessible names.
- Audit the remaining drawer fields: single-control fields stay labels so their caption focuses the
  control; fields that hold multiple controls are plain groups.

Out of scope: changing the external-link editing rules, validation, display or clear behaviour.

## Capabilities

### Modified Capabilities

- `board-model`: the External link field is a control group rather than a click-forwarding label.
