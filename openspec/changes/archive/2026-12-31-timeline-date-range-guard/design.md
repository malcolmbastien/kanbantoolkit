# Design

`src/domain/dates.ts` owns `MIN_SUPPORTED_DAY` and `MAX_SUPPORTED_DAY`; `isIsoDay` requires both a
real calendar day and that range, and `parseDay` returns `undefined` unless `isIsoDay` passes.
Timeline entry construction (`timelineGroupsFor`) and child windows sanitize item dates through
`isIsoDay`, and the view sanitizes the undated tray and date editor values. Store, server API and
workspace validation inherit the same rule; the workspace item validator checks due dates with
`isIsoDay` too. `scheduleRefusalMessage` names the 1900-2100 range.
