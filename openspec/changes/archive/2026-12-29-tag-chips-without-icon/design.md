# Design

The blank slot came from passing `reserve` to `TypeIcon` for tag icons. `TypeIcon`'s `reserve` is
for aligned lists of types; tag chips are inline pills whose name should start at the chip's own
padding. Removing `reserve` from the three tag chip sites leaves tags with an icon unchanged and
lets iconless tags render no placeholder at all.
