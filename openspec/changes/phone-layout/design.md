# Design

## What a phone is for

A phone is for looking at a board and doing one small thing to it: move a card, comment, tick a
checklist item, add a card. It is not for designing a board. That decides what is rebuilt (the
shell, the board, moving a card, the card panel) and what is only made to fit (the other views,
board editing).

## Three conditions, not one "mobile"

Screen size does not tell the input method, so the layout answers to three separate conditions:

| Name | Condition | Decides |
|---|---|---|
| **phone** | `(max-width: 639.98px)` | the shell: top bar, view bar, sheets, lists instead of tables, type scale |
| **handheld** | `(max-width: 639.98px), (max-height: 479.98px)` | panels as layers, the one-row toolbar, one column at a time |
| **coarse** | `(pointer: coarse)` | target sizes, 16 px fields, hold-to-lift, hidden key hints |

`handheld` exists because a phone on its side is 667–932 px wide and 375–430 px tall: wide enough
for the top bar, far too short for a 460 px side column next to a board.

In CSS these are Tailwind variants (`phone:`, `handheld:`, and Tailwind's own `pointer-coarse:`,
plus `no-hover:` for `(hover: none)`). In script they are three hooks in `src/lib/viewport.ts`. A
difference that is only a measure is written as a variant; script decides only where the structure
differs — a sheet instead of a popover, a hold instead of a drag threshold.

## Approaches for the board

- **One column at a time (chosen).** Each leaf column is one page (`min(86vw, 22rem)`), the flow
  snaps, a strip names the columns. Cards are readable, the left-to-right picture survives, and the
  14 % of the next column says there is more. Mini and its tiles remain the whole flow at a glance.
- **Keep the canvas, fix the chrome.** Cheapest, but two half columns stay two half columns, and a
  drag still fights the scroll.
- **Columns stacked as an accordion.** Reads well for one flow; this app stacks several flows on one
  board, and the page becomes endless while the flow's direction is lost.

## Decisions

1. **Sizes are opt-in, at the shared building blocks.** One utility, `tap`, gives a control 44 px
   on a coarse pointer. A blanket rule on every `button` was rejected: it would inflate the remove
   cross on a tag chip and the pips on a card. An audit in the e2e suite is what makes the opt-in
   complete — it lists every control on a screen that is too small.
2. **Fields are fixed centrally.** One `!important` rule in the base layer under `(pointer:
   coarse)`; an important declaration in an earlier layer wins over the utilities, which is exactly
   what is wanted here and nowhere else.
3. **The phone's type scale is one step up** (12 / 13 / 15 / 16 / 18 px for micro / meta / body /
   title / heading), by redefining the tokens under `phone`. The desktop keeps the dense scale.
4. **Panels become fixed layers by variant, not a second component.** The same `<aside>` is a
   column on a desktop and `fixed inset-0` on a handheld screen. What is behind it is `inert`.
5. **One `Sheet` component** for every menu in a narrow window. The card menu's flyouts become
   pages inside the sheet.
6. **Hold to lift.** On touch a card lifts after 350 ms within 10 px; before that the browser owns
   the gesture and scrolls. Once lifted, `touchmove` is prevented so the page cannot take the
   gesture back. A long press that ends where it began opens the card's menu — one gesture, the two
   things a finger wants from a card. Android's own `contextmenu` on long press is suppressed for
   touch so the two do not both fire.
7. **Edge paging.** A lifted card held within 40 px of a flow's side edge for 500 ms scrolls the
   flow by one column; near the top or bottom of the board it scrolls vertically.
8. **Moving without a drag is a first-class path**, not a fallback: `Move to` heads the card menu
   on touch, and the card panel gets a Column control on every device.
9. **The views bar holds five**: Board, Dashboard, Timeline, Flow, Search. Archive goes under More,
   as does whatever a board type offers beyond five.

## What is not verified here

Gestures are exercised in Chromium with synthesised touch input. Safari on a real iPhone — its
long-press callout, its rubber-band scroll, its keyboard resizing the viewport — is not reachable
from this suite and is checked by hand before the change is archived, or named as a gap.
