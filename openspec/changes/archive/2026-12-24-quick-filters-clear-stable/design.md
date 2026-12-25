# Design

In the right-aligned secondary bar, a control inserted before **Filters** grows the bar to the
left and leaves Filters and everything after it at the same x position. The bar's Clear filters
control therefore moves to the left of the Filters split control.

The Quick filters menu lives in `FiltersControl` and dismisses on outside mousedown. The bar's
Clear filters control is exempt from that mousedown dismissal, and a document click listener
closes the menu after the button's own click clears the filters. Since the menu stays open until
the filters are gone, `ActiveFilterNotice` never needs to show between mousedown and click.
