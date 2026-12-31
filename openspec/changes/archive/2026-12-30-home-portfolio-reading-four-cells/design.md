# Design

`homeBoardReadings` stops emitting the `unserved` cell for portfolio cards; the portfolio summary
still computes coverage for the portfolio board's own health tiles and search, which read separate
surfaces. `ReadingStrip` always uses `grid-cols-4`, so work and portfolio cards both share four
equal cells and portfolio labels get more room. Unit and browser tests now expect four keys and
check equal cell widths and the absence of **No coverage** on home cards.
