# Design

Delete `FiltersControl` and restore the plain **Filters** button in both the handheld and wide
secondary bars. React state for the quick menu and its notice suppression goes with it;
`ActiveFilterNotice` returns to hiding only while the filter drawer is open. The filter drawer's
status checkboxes, saved filters and the floating notice keep working as before.
