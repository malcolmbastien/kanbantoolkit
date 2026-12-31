# Design

The shared relationship child row distinguishes its title button as the keyboard and accessible
name while the row surface handles clicks; the title stops propagation so one activation opens
once. Its opener uses `openOrGo`, the same seam dependency and chain rows use: same-board children
replace the drawer in place, away children switch to their own board before opening the drawer.
Away board names reuse `BoardTarget` so they carry the same chip and arrow as chain rows.
