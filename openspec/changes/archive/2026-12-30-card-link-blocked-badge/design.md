# Design

`CardLink` adds `blocked?: boolean` and `blockedReason?: string`, set from the target item in
`buildBoardModel`'s `cardLinks` pass. `Card.tsx`'s link equality check includes both fields so a
blocked toggle re-renders the card face.

`DependencyLinks` in `CardParts.tsx` adds `data-card-link-blocked="true"` and a compact rose badge
with a triangle icon and **Blocked** text before the stage pill when `link.blocked` is true. The
row's title appends `, blocked` and the blocked reason when present. The source card's own blocked
surface and row styling are unchanged; the badge describes the linked item, not the source card.
