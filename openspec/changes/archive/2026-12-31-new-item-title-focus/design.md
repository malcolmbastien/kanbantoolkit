# Design

`addCard` already opens the new item and sets `titleFocusItemId`, which `ItemPanel` consumes to
focus and select the Title textarea. `useReturnFocus` now restores its opener only when nothing
else has claimed focus (active element missing, body, or disconnected); an already-focused new
panel therefore keeps the caret. Tests hold pointer down and pause before release on every create
path with a drawer open, then assert the Title value and focus.
