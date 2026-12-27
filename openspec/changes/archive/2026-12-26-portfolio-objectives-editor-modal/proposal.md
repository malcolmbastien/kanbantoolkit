# Proposal

## Why

Portfolio boards carry lots of reading — period summary, glance and strategy map — and embedding
the objective editors in that page competes with all of it. A dedicated modal lets a writer manage
the selected period's objectives without distraction while the board stays visible behind it.

## What Changes

- Move the Edit objectives surface into a modal dialog over the reading board, with a scrollable
  body holding the period picker, period header and editable objective cards.
- Move Save / Cancel into the modal footer, keeping the draft semantics; Save/Cancel/Escape/backdrop
  closes the dialog, with Cancel discarding.
- Keep the reading board behind the scrim on live saved data until Save; only the modal editor reads
  the draft.
- Keep the secondary-bar Edit objectives / Periods / Board settings actions in normal order behind
  the modal rather than replacing them with Save/Cancel.
- Update browser coverage, guides, AGENTS and the initiative-hierarchy spec; archive and validate.

Out of scope: changing objective fields, period management or mapping behavior.
