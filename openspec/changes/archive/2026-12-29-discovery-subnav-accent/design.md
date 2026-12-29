# Design

## Context

`DiscoveryView.tsx` shares the board canvas and reading controls with Delivery. Its toolbar uses
generic slate steps while its canvas already uses warm paper tokens. Stitch independently
recommended keeping the canvas warm and moving the distinguishing signal to the sub-nav bar with
warm parchment, a 2px stone stripe, warm ink, a mode pill and warm active controls.

## Goals / Non-Goals

**Goals:**

- Make Discovery recognisable from its sub-nav bar alone, in light and dark themes.
- Keep Discovery warm/exploratory and Delivery cool/operational.
- Keep all six column hues and reserved rose/amber/violet signals distinct.

**Non-Goals:**

- Changing Delivery's sub-nav styling or canvas ground.
- Changing Discovery's columns, dashed frames, controls or behaviour.
- Recolouring warning, blocked or crowded states.

## Decisions

- **Add `--color-discovery-bar*` role tokens.** Light and dark exact Stitch hexes live in
  `src/index.css` and `src/dark.css`, so utilities and inline states switch without `dark:` classes.
- **Use an inset bottom shadow for the 2px stripe.** The bar keeps its 1px hairline and draws a
  2px warm-stone stripe inside its bottom edge.
- **Warm the Discovery controls.** The mode label becomes a pill; Option and active Filters/Activity
  use the warm-stone active fill, while inactive controls use the pill fill and warm ink.
- **Quiet the dark canvas dot.** Keep dark ground close (`#1c1a17`) and lower the dot to `#2e2a24`.

## Risks / Trade-offs

- Shared toolbar controls from `DetailDial`, `ConnectionsToggle` and `BoardDesignActions` remain
  neutral; the bar ground/stripe/ink still distinguishes the view, and changing shared components
  would affect Delivery.
- Warm parchment must not swallow the warm Stone accent itself; the 2px stripe and pill provide
  contrast at rest without a filled hazard colour.
