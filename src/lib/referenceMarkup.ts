/**
 * The two inline reference chips, in one place so the rendered markdown, the TipTap node views
 * and the editor's suggestion rows use the same marks.
 */

/** A teammate tagged with `@`. Matches the pill comments already use for people. */
export const USER_MENTION_PILL =
  'rounded-full bg-indigo-50 px-1.5 py-px text-micro font-medium text-indigo-700 ring-1 ring-indigo-200'

/**
 * A card referenced with `#`: a quiet neutral chip so it reads as a way to another card. The
 * layout leaves room for the card mark, title and status beside one another, and wraps inside
 * the paragraph when the title is long.
 */
export const CARD_REFERENCE_PILL =
  'inline-flex max-w-full flex-wrap items-center gap-x-1 gap-y-0.5 rounded-md bg-slate-100 px-1.5 py-0.5 align-baseline text-micro font-medium text-slate-700 ring-1 ring-slate-200'

/** A fallback target no longer in the workspace is still readable, but visibly not live. */
export const MISSING_REFERENCE_PILL = 'opacity-60 line-through'
