# Design

## Left rail card

Each `data-objective-rail-item` remains one uniform `h-24` button. Its top line is the objective
title with the health pill; its middle is `StageProgressBar` with the rollup's stage counts; its
bottom line reads `percent% · done/total done` (or `No mapped work`) and a bordered
`N Initiative(s)` pill. The health chip is rounded-full uppercase; the selected card keeps the
indigo/violet outline and wash. No Mapped initiatives line remains.

## Focused detail order

The focused detail body renders `data-objective-static` first (description and inline Key Results),
then `ObjectiveWarning` when the objective is at risk or on watch, then the mapped initiatives
section at the bottom. The rail still owns the health/progress reading, so no Health or Progress
tiles return.
