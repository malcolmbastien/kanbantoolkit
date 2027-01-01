# Design

The wide Full and Summary initiative faces render their decorative stack sheet only when
`selectedFocus` is false. `selectedFocus` is the single-selection state that already moves the
indigo frame onto the inner initiative card; hiding the sheet in that one state removes anything
below the frame and any stack-border tint beside its rounded corners, while keeping the reserved
bottom padding and all hover and unselected behavior; no layout shift occurs when selecting.
