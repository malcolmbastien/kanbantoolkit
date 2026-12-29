# Design

`inDiscovery` is the one predicate. `parentRefusal` returns `discovery` for a discovery child
before asking about candidates and for a discovery parent, so `canSetParent` and every picker,
drop preview, bulk roll-up and store/API write agree without a second rule. The card menu and
drawer read the same state: discovery options show disabled **Set parent…** / **Remove parent**
rows (phone sheet rows carry the reason hint), hide child-card actions, omit the Parent field in
Overview and keep the already-hidden Dependencies section. Existing parent edges remain readable
but cannot be added or removed while the item is in discovery. Parent candidate lists also filter
`inDiscovery` directly.
