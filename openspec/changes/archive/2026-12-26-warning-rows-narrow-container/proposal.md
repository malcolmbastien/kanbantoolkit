# Proposal

## Why

The expanded **Issues with warnings** rows kept their fixed grid columns when the side drawer
narrowed the portfolio board, squeezing the issue title column until names were cut off.

## What Changes

- Make the rollup card a CSS container and enable the aligned grid only when its own width is at
  least `44rem`.
- Below that container width, including with the drawer open, rows use wrapping flex and issue
  titles wrap whole rather than clipping; wide rows still truncate with the full title in `title`.
- Update e2e coverage, guides, AGENTS and the initiative-hierarchy spec.

Out of scope: the aligned wide-grid columns and the compact row height.
