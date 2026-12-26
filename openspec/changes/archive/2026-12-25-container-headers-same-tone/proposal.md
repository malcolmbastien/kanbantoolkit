# Proposal

## Why

Nested split container headers used a deeper stage tint than top-level column headers. Container
headers read as a different kind of column instead of sharing the same stage colour as the columns
they sit in.

## What Changes

- Give every split container header the same stage-tinted header as a top-level column; the layout
  glyph and no-drop refusal still mark it as a group rather than a drop target.
- Keep nested leaf cells on the plain solid cell header.
- Update browser coverage, guides and the board-model spec.

Out of scope: drop rules, stage colours, lane controls and initiative-flow section headers.

## Capabilities

### Modified Capabilities

- `board-model`: split container headers share the top-level stage tint at every depth.
