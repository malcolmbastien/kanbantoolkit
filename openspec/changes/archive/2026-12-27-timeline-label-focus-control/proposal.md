# Proposal

## Why

Off-screen work in the Timeline was signalled by floating left/right pills drawn over the chart.
They competed with the bars and vanished as the reader scrolled, while the initiative list already
identifies every row and is the natural place to navigate the axis.

## What Changes

- Remove the floating edge-hint pills from the Timeline chart.
- Add a subtle focus control to every Timeline label row that has a plotted bar. Activating it
  scrolls the axis so that row's bar is centred in the visible chart.

Out of scope: changing scale, today centring or which bars are drawn.
