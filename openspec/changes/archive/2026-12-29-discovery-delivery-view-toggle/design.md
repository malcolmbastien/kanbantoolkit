# Design

In `WideTopBar`, the two primary entries (`discovery` and `board`) leave the flat map of view
buttons and render inside a `role="group"` labelled **Primary board views**. The group is a
rounded inset track (`border-slate-300 bg-ground p-0.5`) holding two segments with a 2px gap; the
active segment keeps its existing stage-related wash and border (`amber` for Discovery, `indigo`
for Delivery) plus a small shadow, while the inactive segment is transparent until hover. The
remaining views keep their individual bordered buttons after the toggle.

`aria-pressed` and accessible button names stay on each segment, so switching and accessibility
queries are unchanged. `useBarWords` still measures the real row and collapses the segment labels
with the other view labels when tight. The phone view bar and portfolio boards (which lack the
pair) are untouched.
