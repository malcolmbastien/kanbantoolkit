# Proposal

## Why

Stacked full-width objective cards grew with every objective and buried the current objective's
key results and mapped work in a dense flow. A master–detail inspector keeps a predictable compact
objective rail on the left and reserves the right for the selected objective's details.

## What Changes

- Add a uniform-height **Objectives** rail on the left, each item showing title, health, progress
  and initiative count; selecting an item (or a **Portfolio at a glance** row) focuses the detail.
- Replace the stacked objective flow cards on the right with one focused detail panel containing
  the selected objective's reading, description, key results and mapped initiatives.
- Render mapped initiatives as a scannable stage-grouped status list in order **In Progress**,
  **Not Started**, **Backlog**, **Done**, with board origin, progress and plain-English risk notes;
  rows open the initiative and keep the card menu.
- Keep the existing visual style (Soft Tint + Cap detail card, stage chips, progress bars, compact
  dashboard tiles) and stack rail above detail on narrow windows.
- Update browser coverage, guides, AGENTS and the initiative-hierarchy spec; archive and validate.

Out of scope: changing objective data, health rules, heatmap columns or the inventory editor.
