# Design

The Mini branch of `Card.tsx` drops the `data-card-marker="exit-criteria"` span. Its accessible
label and `hoverLayer` already include `exitCriteriaLabel(exitCriteria)`, so the reading remains
available on hover or focus without borrowing the dot language reserved for blocked and warning
markers. The root `data-card-exit-criteria` state attribute stays for consistency across levels.
