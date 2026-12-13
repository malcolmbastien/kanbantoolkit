# Design

## Context

The Cards tab renders its creation rows unconditionally: colour swatches, a name input, an add button, and — since the type icon landed — a second, permanently-open icon row in both the edit row and the new-type row. `ColorSwatches` already solves the "many choices, one line" problem with a fixed-position popover that follows its trigger in the DOM, closes on an outside press, and handles Escape in the capture phase so the settings dialog (which traps Escape to close) is not closed by the panel's Escape.

## Goals / Non-Goals

**Goals:**

- The tab opens on its lists. Creation asks for its space only when asked.
- The icon picker takes one trigger's width until summoned, and then reads exactly like the colour picker beside it.

**Non-Goals:**

- Collapsing the Tags tab's new-tag row or the template editor's rows — different surfaces, not asked for here.
- Changing what creating or cancelling means: Enter creates, Escape cancels, a refusal is still said beside the list.

## Decisions

- **One button each, standard secondary styling** — the same bordered button as *Save as template*. **New card type** and **New initiative kind** name the thing being created, matching the *Add type* / *Add kind* buttons inside the forms, which keep their words.
- **Open means the input is focused**, mounted with `autoFocus`, so the form is ready to type in the same press that summoned it. Creating (or cancelling) unmounts it and clears the name and icon, so the tab always settles back to the lists — the same resting state it opens in.
- **The icon popover mirrors `ColorSwatches` piece for piece**: fixed panel positioned from the trigger's rect and kept inside the window, outside-press and scroll/resize close, Escape in the capture phase returning focus to the trigger. Two pickers side by side then behave as one idea.
- **The trigger states the current choice** — the glyph in the type's colour, or the dash that already means "no icon" elsewhere — and its label reads *"Bug type: Bug"* / *"Bug type: No icon"*, as the colour trigger reads *"Type colour: Rose"*. The panel is a named group (`Bug type icon`) of pressed-state buttons, so the choice stays legible to a screen reader without opening anything.
- **The edit row returns to one line**: colour trigger, icon trigger, name, Save, Cancel. The second line the inline selector needed disappears with it.

## Risks / Trade-offs

- One more click to create a type. That is the point: creation is occasional, reading the vocabulary is constant, and the button says where the form went.
- Two popover implementations (colour, icon) now coexist. They share trigger-placement logic by copy rather than by extraction; if a third picker arrives, extracting the fixed-panel shell becomes the right move.
