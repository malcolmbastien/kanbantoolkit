# Design

`WorkMapCanvas.onPointerDown` recognises `pointerType === 'mouse' && button === 2` and lets it start
the same pointer-capture pan path even when the target is a node button; it prevents the pointerdown
default and the canvas `onContextMenu` prevents the browser menu. Touch and left-button presses over
buttons still return early so taps and selections behave as before.
