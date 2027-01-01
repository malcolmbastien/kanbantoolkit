# Design

`src/index.css` owns the shared curve (`--motion-ease: cubic-bezier(0.22, 1, 0.36, 1)`), the short
durations and the `motion-*` classes. Every animation uses `animation-fill-mode: backwards` so a
finished entrance leaves no transform on the element — important for drawers, whose fixed children
must keep the viewport as their containing block. The global reduced-motion rule sets animation and
transition durations to effectively zero.

- New arrivals are recorded as transient view state (`arrivedItemId`) by the creation actions, so
  filters, board switches and opening a board never animate existing cards.
- Blocking and completion pulses use a small `usePulse` / `useFreshIds` helper for only the
  transition into the state; completion identities come from the board model's rollup bucket so a
  card moving between lanes still animates in its new cell.
- The card root keeps no CSS transition; only the one-shot arrival or blocked-wash animation is
  added for the short window. Drawers, sheets and menus add their entrance class to the root they
  already render; the Done stamp swaps its check for a path with `pathLength="1"` so the draw can
  use `stroke-dashoffset`.
