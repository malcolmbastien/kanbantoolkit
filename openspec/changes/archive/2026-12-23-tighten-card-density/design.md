# Design

The card faces share their horizontal inset through `CardHeader`, body/footer wrappers and the
boundary body. Move those from `px-2` (8px) to `px-1.5` (6px); Compact rows use `pl-1.5` alongside
their existing `pr-1.5`. For Full cards, the body becomes `gap-1 px-1.5 pb-1.5 pt-1.5` (4px gap,
6px vertical padding); `CardFooter` and the wide initiative footer become `px-1.5 pb-1 pt-1`; the
exit-criteria section becomes `px-1.5 pb-1 pt-1` and its row uses `py-px`. Summary's title row,
progress and footer keep their vertical measures but share the 6px side inset. Typography, chip
heights and header strip heights are untouched.
