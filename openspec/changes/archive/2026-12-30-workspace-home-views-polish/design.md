# Design

## Selections, not additive filters

Category and label clicks remain view/URL state (`category`, single `label`, `band`) but select one
entity at a time: clicking a category clears any label; clicking a label clears any category and
replaces any earlier label; clicking the selected choice again returns to Workspace Home. The main
`h1` shows the selected category or label name instead of **Workspace Home** (`data-home-title`),
and the board section heading becomes **Boards** while a selection is active. Category and label
filter chips are removed; the board-type chips remain.

## Rail counts

The rail computes category counts under the active band/label/archive reading and label counts
under the active band/category/archive reading. Every count sits in the same fixed-width right
column, followed by a reserved action slot, so all categories and labels align in one column.
The Today entry reads the same assigned work as Today's My work table and shows the open-issue total
plus a red count of overdue-or-blocked issues (omitted at zero).

## Cards, templates and reading cells

Board cards only: the Cards/List toggle, List component and `layout` URL state are removed; old
`layout=list` links normalize to cards. Template cards become small dashed-indigo design-sheet
cards with a **Template** mark, kind badge, compact flow/lane count line, **Open design** and a
primary **Use template**, with no preview block, filler description or template counts.

Reading cells keep their tint roles, but the label sits in a two-line-safe area with wrapping and
no truncation; the portfolio strip gives **No coverage** extra width and a fixed minimum cell
height keeps values aligned across cards.
