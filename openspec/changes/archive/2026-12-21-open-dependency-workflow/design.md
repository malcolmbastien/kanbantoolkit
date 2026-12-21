# Design

- Filter crossing links in `boundaryEntries` to `isOpen(dependencyState(...))` before grouping.
  This one derivation feeds the workflow, the global Connections overlay and boundary selection,
  so the three surfaces cannot disagree about a resolved wait.
- The dependency workflow renders only `STAGES.filter((stage) => stage !== 'done')`. Because a
  Done dependency has no open dependency state, the three rendered columns are the complete set
  of live stages.
- The dependent list on an entry contains only dependents with open links, so **Waited on by**
  matches the open wait the workflow represents.
- A resolved link remains in `dependenciesOf` and the Relationships drawer; only the boundary
  workflow and its boundary connector drop it.
