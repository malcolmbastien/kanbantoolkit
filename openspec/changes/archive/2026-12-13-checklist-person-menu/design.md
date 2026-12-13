# Design

## Context

The previous change laid a native `<select>` invisibly over a person icon, so the click opened the browser's dropdown directly. Native dropdowns render options as plain text — no avatars, no alignment control — which reads cheap next to the drawer's People field, where `PersonPicker` rows lead with `PersonAvatar` (photo or initials, one component everywhere a person is drawn). The calendar keeps its native picker because the browser's calendar is already the polished, expected surface; a people list is content the app owns, so the app should draw it.

## Goals / Non-Goals

**Goals:**

- Assigning a sub-task shows faces, aligned: one fixed avatar slot per row, names in a column, the current person ticked.
- The control reads at rest: avatar when assigned (the read-back the old initials chip gave), generic person icon when not.

**Non-Goals:**

- Search/filtering inside the menu (the row would need a combobox, which is `PersonPicker`'s job in the People field).
- Any change to the date control beside it.

## Decisions

- **A button-triggered fixed menu, placed like the swatch panels.** The button records its rect; the panel is `position: fixed`, right-aligned to the button (it lives at the drawer's right edge), clamped inside the window, flipped above when it would overflow below. Outside press, scroll/resize and capture-phase Escape close it; Escape returns focus to the button — the same dismissal grammar as `ColorSwatches`, so the drawer keeps one feel for anchored panels.
- **Rows mirror `PersonPicker`'s**: `PersonAvatar` (24px, photo or initials) in its fixed slot, name truncating in a flex-1 column, a `Check` at the trailing edge on the current assignee. *Nobody* occupies the same slot with a dash mark, so names align whether or not a row is ticked. A former-member assignee (id no longer in `users`) gets a top row with the gone avatar and the drawer's former-member words, ticked, so the current state is always choosable and clearable.
- **The button is the read-back.** With an assignee it shows their avatar; without, the generic person icon. The old initials chip beside it would say the same thing twice, so it is removed — the row loses a fragment and gains a control that states its own value.
- **Rows are real buttons in tab order**, picking on click and closing. Arrow-key roving is not implemented, matching the type menu and swatch panels in the same drawer.

## Risks / Trade-offs

- One more anchored panel in the drawer — but a menu is what this control always showed; it is now drawn by the app instead of the browser, which is the point.
- A long people list scrolls inside a capped panel; the panel height estimate only drives the flip-above decision, so a misestimate merely picks the worse side, never clips.
