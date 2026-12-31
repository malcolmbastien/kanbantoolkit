# Design

`ItemPanel` derives open dependencies from `openDependenciesOf(item.id, graph)` and filters blocked
ones for the Relationships notice. A shared `dependencyReferenceList` helper renders each item as a
selectable row with its stage and, when the linked item has `blocked`, a rose **Blocked** badge with
the reason in the title.

- **Overview:** a card's `waiting` warning with `refs` renders the lead sentence plus
  `dependencyReferenceList(refs)` in amber, so each open dependency is its own row instead of inline
  prose.
- **Relationships → Depends on:** when any open dependency item is marked blocked,
  `dependencyGroup` shows a rose `data-dependency-blocked-notice` above the dependency rows listing
  only those blocked items; otherwise no notice is drawn. The normal rows still list every link and
  keep their remove controls.
- Each notice/list row calls `openOrGo` like a dependency link row.
