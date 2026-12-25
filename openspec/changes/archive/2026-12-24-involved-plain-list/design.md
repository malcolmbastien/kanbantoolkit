# Design

The list already groups each person's assigned work beneath their name; dropping the per-person
qualifier and the section hint leaves the same aggregate answer with less to read. People assigned
directly to the initiative still lead the list, then people reached through work below, but the
order no longer carries a visible label.

`initiativeInvolvement` keeps its `direct` fact to preserve the ordering; the drawer does not render
it.
