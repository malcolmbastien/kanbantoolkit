# Design

`layoutWorkMap` seeds initiatives on a ring, seeds people beside or between their connected
initiatives, then runs a fixed number of spring/repulsion/gravity steps with no randomness or
clock. A final rectangle pass removes any overlapping cards. The output is translated into a
bounded canvas with stable padding, and edge paths are drawn boundary-to-boundary with a small
deterministic arc.
