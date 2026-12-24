# Design

`BoardSearchView` removes the `LaneAge` helper and its `now` value from both the desktop table and
the phone row meta. The desktop **Due** cell renders `DueChip` when `dueState` is defined and an em
dash otherwise; both `DueChip` uses in Search receive `whitespace-nowrap` so an overdue label stays
on one line.

The **Name** cell no longer renders the **Blocked** badge. The **Status** cell becomes a flex-wrap
group with the rose **Blocked** badge ahead of the status pill; the phone row meta places Blocked
next to the status pill too. Phone rows keep their other metadata unchanged, minus lane age.
