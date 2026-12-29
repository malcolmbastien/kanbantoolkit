# Proposal

## Why

Full detail cards carry too much padding and space between their elements: 6px side insets, a 28px
header strip, 6px body padding, 4px body gaps and generous chip/footer spacing. The board reads
more sparsely than its dense working surface needs.

## What Changes

- Full cards use 4px left/right padding in the type/category header strip, body, footer and
  exit-criteria checklist; the header strip is 26px.
- The Full body uses 4px top/bottom padding and a 2px vertical gap; its blocker callout uses
  `px-1.5 py-1`; its footer uses 2px top/bottom padding; the checklist section uses 2px
  top/bottom padding with 1px row spacing.
- Wide initiative cards at Full use the same tighter header, body and footer spacing.
- Full-card chips use slightly tighter horizontal padding and internal gaps.
- Summary, Compact and Mini spacing, and external dependency card spacing, stay unchanged.

Out of scope: card fields, sizes of avatars or priority marks, warnings, rollups, Summary and
Compact density rules.
