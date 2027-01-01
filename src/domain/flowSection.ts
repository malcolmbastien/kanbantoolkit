/**
 * The Flow view's sections.
 *
 * One reading of a board is still one page, but its charts answer three different questions:
 * how long work takes, what is in flight and how old it is, and how predictable delivery is.
 * The chosen section is view state and part of the URL, like the window and the flow filter.
 */

export const FLOW_SECTIONS = ['cycle', 'wip', 'delivery'] as const
export type FlowSection = (typeof FLOW_SECTIONS)[number]
export const DEFAULT_FLOW_SECTION: FlowSection = 'cycle'

export function isFlowSection(value: unknown): value is FlowSection {
  return typeof value === 'string' && (FLOW_SECTIONS as readonly string[]).includes(value)
}
