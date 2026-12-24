# Design

Add Tailwind's arbitrary `[scrollbar-gutter:stable]` utility to the `[data-board-search]` scroll
container alongside `overflow-auto`. The gutter is reserved inside that scroller whether or not a
vertical scrollbar is present, so the centered `max-w-6xl` column keeps the same content width and
left offset as results grow or shrink. This mirrors the drawer scroll region's stable gutter.

A browser regression checks the horizontal box of the query field, filter card and results table
before and after toggling a short query and the full scrolling live list, and asserts a real
vertical overflow change in the scroller.
