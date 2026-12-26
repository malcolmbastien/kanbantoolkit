# Proposal

## Why

Because the combined appearance popup stays open while colour and icon are chosen, a visible Done
button gives a clear, predictable way to finish and dismiss it alongside Escape and an outside
press.

## What Changes

- Add a footer **Done** button to the shared appearance popup for workflows, Board settings and
  template vocabulary controls; pressing it closes the popup and returns focus to its trigger.
- Keep Escape, outside click, outside scroll/resize, internal wheel/scrollbar handling and the
  fitted panel dimensions unchanged.
- Update browser coverage, guides, AGENTS.md and the board-model spec.

Out of scope: selection behavior, Name commit semantics and popup size.

## Capabilities

### Modified Capabilities

- `board-model`: appearance popups offer a footer Done button that closes them and restores focus.
