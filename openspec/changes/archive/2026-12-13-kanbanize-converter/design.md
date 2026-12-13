# Design

## Context

The converter is ported from PR #10 (`migration/kanbanize/` at `8d6ece9`), whose feature base differs from today's `main`: checklist details and attachments have since landed (attachments also gained a filesystem store), while card colour, related cards, lane kind and exit criteria were deliberately not adopted. The port therefore keeps the PR's reader, HTML→Markdown conversion with its editor round-trip check, report discipline and upload idempotency, and adapts everything that wrote to the missing fields.

## Goals / Non-Goals

**Goals:**

- The same conversion quality as the PR: deterministic output, byte-identical reruns, server-validated results, and a report that names every loss.
- English on every user-facing surface: command names, output filenames, report keys and codes, summaries and errors.

**Non-Goals:**

- Internal identifier purity. Code-internal names may stay as ported; nothing a user reads is German.
- Preserving colour/related/criteria data anywhere. It is reported as dropped (see below), not parked in a sidecar of our own invention.

## Decisions

- **Dropped means reported, with new codes.** Where the PR wrote `Item.color`, `relatedIds`, `Lane.kind`/`exitCriteria` or `Item.criteriaChecks`, the port emits a warning+counter instead: `colour_dropped` (per card with a known colour), `relative_dropped` (per relative pair), `parent_link_dropped` / `dependency_dropped` (refused fallbacks that the PR kept as related), `exit_criteria_dropped` (per lane), `criteria_ticks_dropped` (per card) and `lane_kind_dropped` (per lane). Unknown colours keep the existing unknown-colour warning, renamed.
- **English is a surface, applied by rename**: commands `convert`/`import`/`attachments`; files `report.json`, `oversized/`, `attachments-report.json`; report keys (`cards`, `counters`, `warnings`, `oversized`); warning codes translated code-by-code; the export's own input folder names (`rohdaten/`, `anhaenge/`) stay, because they are the input's layout, not our vocabulary.
- **The import stays one-shot and unretried.** `import` posts once (429 waited out; network error reported as ambiguous, exactly as the PR designed), and `attachments` remains safe to rerun against its checksum skips.
- **Validation is reused, not duplicated.** Converted output still passes through the server's own parsers (`parseWorkspace`, `readDesign`) inside the converter, so a conversion this build cannot store fails in the tool, not at import time.

## Risks / Trade-offs

- Teams migrating with exit criteria or card colours in their export lose that data — now visibly, in the report, rather than silently. If exit criteria land as a feature later, the mapping is a small addition to `structure.ts`/`cards.ts` and the codes retire.
- The fixture is invented, like the PR's; a real export exercises paths no test covers. The report is the mitigation.
