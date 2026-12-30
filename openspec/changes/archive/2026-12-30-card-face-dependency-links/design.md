# Design

`BoardModel.cardLinks` resolves each active item's non-archived dependency links once per graph
change: id, title, stage (`statusStageOf` semantics: an initiative's rollup bucket, otherwise its
placed stage, defaulting to Committed) and whether the linked item lives on another board. Both
`BoardCanvas` and `BoardSummary` pass the reading to `Card` and `revealItem` as the open handler.

`DependencyLinks` in `CardParts.tsx` renders the section only in the Full face, after the
exit-criteria checklist. Rows stop click/pointer/key propagation and call `onOpenLink`, which
reuses `revealItem` to navigate when needed and open the linked drawer. `cardPropsEqual` compares
the link arrays by value so cards still skip unchanged renders.
