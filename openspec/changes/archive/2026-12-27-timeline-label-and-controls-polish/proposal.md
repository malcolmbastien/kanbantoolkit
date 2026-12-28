# Proposal

## Why

Several Timeline affordances were inconsistent or distracting:

- A **Show hidden dependency** control appeared when scrolling past an endpoint; it added
  unnecessary UI instead of letting the visible dependency layer speak for itself.
- The **undated** count looked like a link but only scrolled a tray that was often already on
  screen, with no visible indication of what changed.
- Only an initiative's title opened its drawer; the rest of its frozen label cell did nothing.
- The link and calendar icons were missing on spans and derived bars, while hidden handles could
  still be hovered through the frozen label column.

## What Changes

- Remove the hidden-dependency control and its notices entirely; dependency lines and
  conflicts-only remain the reading.
- Make a heading's undated count highlight that lane's undated items in the tray, scroll the first
  into view and focus its Schedule control.
- Make the whole frozen label cell open the item drawer, except its own embedded controls.
- Give every writable chart entry — spans, single-day targets and derived bars — link and
  date-editor actions, with derived bars still not draggable, and stack those actions below the
  sticky label column's z-index so they cannot be hovered or clicked while covered.

Out of scope: dependency truth, schedule validation and rollup arithmetic.
