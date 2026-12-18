# Design

In `dark.css`, the ground rises from `oklch(0.17 0.02 258)` to `oklch(0.185 0.02 258)` and the card
surface from `oklch(0.25 0.022 258)` to `oklch(0.30 0.022 258)`. Neutral 50/100/200/300 steps and the
hue 50/100/200 steps lift together so bands, borders and tinted cards stay coherent. The two
script-computed constants that mirror the dark surface (`DARK_SURFACE` and the first-paint body
ground) move with the stylesheet, and `legibility.test.ts` keeps them in step. The existing dark
hierarchy stays: ground < column wash < band < card.
