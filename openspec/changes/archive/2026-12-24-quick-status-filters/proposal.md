# Proposal

## Why

Opening the filter drawer to turn on a common status filter is more steps than the frequent
reading needs. The Filters control in the board's secondary bar can carry a chevron beside its main
button, opening a small menu of the common status filters without leaving the board.

## What Changes

- The board's **Filters** control becomes a split control: the main button still opens the Card
  filters drawer and carries no count badge, while an embedded chevron opens a **Quick filters**
  menu.
- The quick menu offers the five status filters — **Blocked**, **Overdue**, **Due soon**,
  **Late start** and **Unowned** — as checkable items reflecting the same filter state as the
  drawer.
- Toggling a quick filter applies it immediately and keeps the menu open for another; the menu
  closes on Escape, an outside click, scroll, resize, opening the drawer, switching boards or
  entering Edit layout, and opening it from an open drawer closes the drawer first.
- The menu is a fixed anchored popover, keyboard navigable, with finger-sized targets on a coarse
  pointer.

Out of scope: adding filters other than these five statuses to the quick menu, changing the filter
drawer or filter semantics, or adding a quick-filter count badge.

## Capabilities

### Modified Capabilities

- `board-model`: the Filters control embeds a quick status filter menu beside its drawer button.
