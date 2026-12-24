# Design

The summary grid (`[data-overview-summary-content]`) and the summary header live inside the
native `<details>` summary. The header remains visible while open, carrying **Collapse** and the
chevron; CSS in `src/index.css` hides the summary grid and removes its bottom margin when
`[data-overview-details][open]` is set. The existing `[data-overview-fields]` wrapper follows
immediately below, so expanding swaps read-only facts for the fields in the same card without
duplicating them.

No component state is added. Closing the details reveals the summary grid again, and the panel's
key by item id keeps each card folded by default.
