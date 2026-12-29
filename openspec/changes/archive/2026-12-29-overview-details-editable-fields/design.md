# Design

`[data-overview-details][open] [data-overview-summary-content]` is hidden again, so the native
Details disclosure swaps the read-only facts for the editable fields without repeating values.

The summary and fields share one field order and layout: Status & column, Priority beside Type or
Category, Parent, People, Tags, Target start beside Target end, Due, External link, Created by.
`StatusColumnField` combines the derived status with the editable Column menu from the value the
summary shows. Unset optional fields exist only in the expanded grid, so they are additions rather
than replacements.
