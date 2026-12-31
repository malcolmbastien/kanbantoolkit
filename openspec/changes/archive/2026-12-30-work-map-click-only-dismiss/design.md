# Design

The shell's outside-press mousedown rule skips `[data-workmap]`. Both Team and Program Work map root
elements own an `onClick` handler: it ignores presses on work-item open actions (which manage the
drawer themselves via toggle/switch) and otherwise dismisses any open card drawer. Child click
handlers still clear or change map selection in the same click. No Work map control changes either
panel on pointer-down.
