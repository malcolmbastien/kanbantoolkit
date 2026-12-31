# Design

`WorkMapView` changes every external-blocker/dependency surface from amber to rose: the overview
list, node cards, dashed canvas edges, List dependency header/rows, inspector eyebrow and legend.
The Discovery group keeps its amber lightbulb card and legend entry. `ProgramWorkMapView` uses
rose for team-dependency edges, rows, headers and legend.

`DependencyInspector` reads the full item from the graph already passed to it. When present it
shows a **Details** card with the description and a compact definition list for blocked state and
reason, priority (using `PRIORITY_META`), target start/end and due date. The header offers **Open
blocker** (`openItem(itemId)` on the current surface, giving the normal off-board notice), and an
external link anchor when the item carries `externalUrl`. `Required by` and `Waits on` rows keep
their selection action and gain a paired 32px open button (`PanelRight`) that calls the same
drawer open path for local initiatives or external blockers. `DependencyRow` remains reusable in
List and Work inspectors with an optional `onOpen`.
