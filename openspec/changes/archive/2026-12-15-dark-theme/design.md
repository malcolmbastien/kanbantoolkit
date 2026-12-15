# Design

## The theme redefines what a colour step means

The interface is written in Tailwind's steps — `text-slate-700`, `border-rose-300`,
`bg-emerald-50` — in some six thousand places. A `dark:` variant beside each would double the
class lists and leave every new component one forgotten variant away from a white patch.

So under `.dark` the **steps themselves** are redefined (`src/dark.css`): `slate-700` is still
"strong ink", `slate-200` is still "a rule", `emerald-50` is still "a faint wash of green" — the
values behind the names are the dark answers. A component written for the light theme is a dark
component without being touched, and a component written next month is too.

This works only where a class names a role and not a colour. Four did not, and each was renamed
once, mechanically, to a token whose light value is the colour it replaced:

| Was | Is | Why one variable could not do both |
| --- | --- | --- |
| `bg-white` | `bg-surface` | A white card is a surface. White words on a red badge are white. |
| `bg-indigo-600`, `bg-rose-700` … (a fill that carries white words) | `bg-solid-indigo-600` … | The same step as *ink* has to get lighter on a dark card; as a *fill* under white words it must not. |
| `bg-slate-200` on a view's root | `bg-ground` | slate-200 is also a rule and a track, which get lighter than a panel; a ground stays below it. |
| `bg-slate-900/50` on a dialog's veil | `bg-scrim/50` | slate-900 is ink, and dark ink is light: the veil would lighten the page. |

## Elevation by lightness

A light interface separates planes with shadow. Shadow is invisible on a dark ground, so the dark
theme separates them by lightness: ground 0.17, wells 0.205–0.225, surface 0.25, rules 0.32–0.40
(OKLCH lightness, one slate hue). Ink runs 0.66–0.97. Hue families keep their hue and their
order; chroma is reduced at the dark end so a wash stays a wash.

## A colour computed in script carries both answers

Type and tag colours are data, and their tints are mixed in script (`tintOn`, `softChipColors`).
A style cannot be re-rendered by a class change, so such a value is written as
`var(--theme-light, L) var(--theme-dark, D)`: the theme sets one of the two properties to
`initial` and the other to empty, and the browser keeps the half that applies. No component
subscribes to the theme, and a theme change repaints without a render.

The dark half is mixed onto the dark surface, so the script holds a copy of that colour
(`DARK_SURFACE`). `legibility.test.ts` reads `dark.css` and fails when the two differ.

## The choice is outside the workspace

The preference is one string under its own `localStorage` key, `kanbantoolkit-theme`, absent for
System. It is not in the persisted store: the workspace is a file people export, share and reset,
and a theme is one browser's answer about one screen. So there is no migration and no
`PERSIST_VERSION` bump.

It is applied as a class on the document element by `startTheme()`, called before React renders.
The content-security policy forbids inline script, so it cannot be set from the document itself;
for the moment before the bundle runs, a media query gives a dark device a dark ground. A
browser set to Light on a dark device may show that ground for an instant — the alternative is a
white flash for everyone on a dark device, which is the worse trade.

## One stepping button, three commands

The bar is short of room and the choice is made once, so the control is one button that steps
System → Light → Dark; its icon is the answer in force and its name says the answer and what the
next press does. The command palette offers the three answers by name, for the person who types
"dark" and means it.

## Verified, not assumed

Contrast is measured on the rendered page (every text node against its composited ground) for the
board at each level of detail, the drawer, the dialogs and each view, in the dark theme. The
light theme is unchanged by construction — every renamed token keeps its former value — and the
existing e2e suite runs in it.
