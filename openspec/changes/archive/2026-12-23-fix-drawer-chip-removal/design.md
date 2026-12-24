# Design

`Field` already renders a plain `<div>` for its `bare` variant so a label never becomes a hit target
for a control narrower than the field. Extend that variant's documented purpose to fields whose
contents are several controls — **People** and **Tags** — and mark those two fields `bare`. The
wrapper keeps the same layout classes, so the fields look and space identically; only the label's
implicit click forwarding goes away. A `data-field` attribute on the wrapper gives tests a stable
handle that does not depend on the wrapper's tag.

Each tag chip gains `data-item-tag` beside its existing remove button so the regression test can
press the chip's words away from its X and confirm the tag stays. The existing `Remove <name>`
accessible names and pointer-coarse 24px remove controls stay unchanged.
