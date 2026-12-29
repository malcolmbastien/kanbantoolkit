# Design

`App` tracks the previous `view` and applies `view-swap-forward` or `view-swap-back` to the view
wrapper only for `discovery → board` and `board → discovery`; any other view change clears it. The
CSS keyframes translate the entering wrapper 22px from its side (Delivery right, Discovery left)
and fade opacity 0 → 1 over 240ms with an ease-out curve. The wrapper keeps `key={view}` so the
animation restarts on each swap; the global `prefers-reduced-motion` rule reduces the animation to
an instant change.
