# Design

The title tracks its focus in `ItemPanel` (`titleEditing`) and renders a compact Done button beside
the field; clicking it blurs the textarea, which ends the edit and writes its single history entry.
Enter on the single-line title does the same. `DescriptionEditor` already tracks `focused`; it adds
a Done button at the right end of its toolbar and handles Ctrl/Cmd+Enter in the editor key handler,
both blurring ProseMirror to end the edit. Buttons use `preventDefault` on mouse down so the field
does not blur before the click completes.
