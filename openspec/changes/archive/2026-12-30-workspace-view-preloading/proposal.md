# Proposal

## Why

Opening Today or Files for the first time fetched their lazy JavaScript chunk on the click, and
the app-wide Suspense fallback replaced the whole view area with an empty region. The workspace
rail disappeared and Files then showed a second loading state for its attachments.

## What Changes

- Warm Today and Files after the workspace shell settles and when their rail entries are hovered,
  focused or pressed, reusing the same module promise React.lazy consumes.
- Render a shell-shaped skeleton for workspace screens while their code arrives, so the rail and
  page shape stay in place instead of blanking.
- Render an already-warmed workspace screen from its resolved module on the first pass rather than
  suspending again for a microtask.

## Capabilities

### Modified Capabilities

- `board-home`: workspace screens preload and keep a shell-shaped placeholder while loading.
