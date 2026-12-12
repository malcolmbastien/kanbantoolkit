/**
 * What the converter tells the person who runs it: counters by name and warnings with a code and the
 * id they are about. Every step of the conversion writes into the same report.
 *
 * Only ids and numbers go in here, never a title, a name or a text from the export: the report is
 * printed and kept, and the export holds people's work.
 */
export interface Report {
  counts: Record<string, number>
  warnings: { code: string; ref: string; detail?: string }[]
}

export function newReport(): Report {
  return { counts: {}, warnings: [] }
}

/** Adds `by` (default 1) to the counter `name`. */
export function count(report: Report, name: string, by = 1): void {
  report.counts[name] = (report.counts[name] ?? 0) + by
}

/** Records a warning about one thing, named by its id (`ref`). `detail` is for numbers, not for names. */
export function warn(report: Report, code: string, ref: string, detail?: string): void {
  report.warnings.push(detail === undefined ? { code, ref } : { code, ref, detail })
}

/**
 * Counts `code` for one thing and names it: the counter goes up by one and a warning with the id says
 * which. The same code for the same id counts once, however often it happens there, so the counter
 * stays the number of things it is about.
 */
export function flag(report: Report, code: string, ref: string): void {
  if (report.warnings.some((w) => w.code === code && w.ref === ref)) return
  warn(report, code, ref)
  count(report, code)
}
