# Design

`CardsInFlight` renders all sorted stage-aging entries inside `data-flow-aging-list` with
`overflow-y-scroll` and a stable scrollbar gutter. A layout effect measures the first five rows'
height and fixes the list to that height, remeasuring on window resize; the list therefore always
shows a scrollbar when there is more work and never resizes its paired panel. There is no View all
toggle or footer button.
