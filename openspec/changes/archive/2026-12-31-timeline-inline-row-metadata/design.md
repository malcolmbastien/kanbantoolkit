# Design

`TimelineLabelRow` keeps its title row and inline dates but moves metadata into a compact
`[data-timeline-label-meta]` cluster on the title line. `typeMark` resolves a card's issue type or
an initiative's category to a `VocabularyMark`; board and owner text truncate; warning is a
`TriangleAlert` mark with an `sr-only` phrase; header work counts keep their undated jump button
inline. `ROW_PX` becomes 76 so the title, dates and the transient date-error line still fit.
