# Proposal

## Why

The **Saved filters** button sits in the filter header beside the title and is easy to miss, so
people may not discover their saved filters. The **No filters / Filters active** status also sits
away from **Clear filters**, making the header feel scattered.

## What Changes

- Move the **Saved filters** control out of the header into its own labelled row below the header,
  above the seven filter fields, with a short helper line.
- Group **No filters / Filters active** next to **Clear filters** at the right of the header.
- Keep the phone Filters toggle showing the active saved filter name and the saved-filter popover,
  active naming and save/update/delete behavior.

Out of scope: changing saved-filter storage, matching or the phone panel structure.

## Capabilities

### Modified Capabilities

- `search`: the Search filter controls put the status beside Clear filters and the saved-filters
  control in its own row below the header.
