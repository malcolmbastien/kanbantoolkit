# Design

The action is a card edit, so it uses the existing `edited` log kind — no schema or migration
change. `toggleCriterionCheck` computes the toggled item first; when `toggleCriterion` returns the
same object (the 500-check ceiling) it stops and writes nothing. Otherwise it looks up the
criterion's words across the lanes (`criterionTextOf`, capped to fit the 2,000-character note
ceiling), appends `logEntry('edited', note)` — which stamps the current author and time — and writes
the card through `writeItems`, so the revision bumps and the normal item sync carries the entry to
the server. The History tab already renders `edited` entries as “Edited — <note>”.
