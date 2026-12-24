# Design

`Field` already renders a plain `<div>` for `bare` fields, preserving the same classes and adding a
`data-field` handle. Pass `bare` on the **External link** `Field`; its two inputs already carry
`aria-label` values and its clear button carries `aria-label="Remove the external link"`.

Audit result: **Status**, **Priority** and **Column** hold no or one full-width control and stay
labels; **Target start**, **Target end** and **Created by** stay labels for their single fields;
**Parent**, **Kind**, **Type**, **People** and **Tags** are already plain groups. No other field
holds several controls.
