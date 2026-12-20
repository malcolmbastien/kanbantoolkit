# Proposal

## Why

Three filter refinements from using the board:

- The **Filters** control showed a number of active filter categories, which readers could not know
  meant categories rather than cards or saved filters. The control should only open the drawer.
- The active saved filter row had an inline **Clear** beside the saved-list clear, repeating the
  summary control; the fuller summary button above the saved filters is the one place to clear.
- In **Dim** mode non-matching cards remained clickable, draggable and selectable. They are present
  only as context, so they should not act until the filter is cleared.

## What Changes

- Remove the active-filter count badge from the board **Filters** control (wide and phone) and from
  the floating notice's heading. The drawer summary and notice still report shown/total cards.
- Remove the inline **Clear** action on the active saved-filter row; the summary's **Clear filters**
  button above the saved filters deactivates the filter without deleting the saved entry.
- Make filter-dimmed cards context only: they stay visibly dimmed but cannot open, be selected or
  shift-clicked, dragged, focused, right-clicked, hover-previewed, follow external links or tick
  exit criteria until cleared or matched. Clearing the filter restores interaction.

## Capabilities

### Modified Capabilities

- `board-model`: the Filters control and notice carry no active-category count; the saved-filter row
  uses the summary Clear; Dim-mode non-matching cards are context only.
- `phone-layout`: the handheld toolbar's Filters control has no count badge.

## Impact

- `src/components/BoardView.tsx`, `ActiveFilterNotice.tsx`, `FilterPanel.tsx`, `Card.tsx`,
  `CardParts.tsx`
- Playwright filter, phone toolbar and card/menu coverage
- `docs/using.md`, `AGENTS.md`
