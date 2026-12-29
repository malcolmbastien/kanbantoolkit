import type { BoardBand, Stage } from '@/domain/types'

/*
 * Colour primitives. `mix` and `tintOn` turn a colour into another colour; nothing here leaves
 * an alpha channel behind, because a translucent surface is a filter over whatever is behind it
 * rather than a colour of its own.
 */

const channels = (hex: string) => {
  const h = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}

const toHex = (rgb: number[]) => '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')

const mix = (hex: string, onto: string, amount: number) =>
  toHex(channels(hex).map((c, i) => c * (1 - amount) + channels(onto)[i] * amount))

/**
 * A colour as a solid tint over white.
 *
 * The card face used to be the type colour at 10% alpha, which is not a colour at all — it is
 * a filter over whatever happens to be behind it. The same card therefore came out slate-tinted
 * in Backlog, indigo-tinted in In Progress and emerald-tinted in Done: a team reading its own
 * board was reading the column, not the card. Compositing it here means a card is the colour it
 * says it is, wherever it sits.
 */
export function tintOnHex(hex: string, alpha: number, base = '#ffffff'): string {
  return mix(hex, base, 1 - alpha)
}

/**
 * The card surface of the dark theme, as the hex `--color-surface` resolves to in `dark.css`
 * (`oklch(0.30 0.022 258)`). A tint is composited in script, so the script has to know what it
 * is compositing onto; the two are kept in step by `legibility.test.ts`.
 */
export const DARK_SURFACE = '#272e39'

/**
 * A value for a `style`, with a light answer and a dark one.
 *
 * A colour chosen by a person — a type's, a tag's — cannot be a class, and a tint of it is a
 * different colour on a dark card than on a white one. The theme sets two switches
 * (`--theme-light`, `--theme-dark`; see `dark.css`): the one in force is `initial`, so its `var()`
 * falls through to the fallback, and the other is empty and contributes nothing.
 */
export function themed(light: string, dark: string): string {
  return `var(--theme-light, ${light}) var(--theme-dark, ${dark})`
}

/**
 * The same tint for a `style`: over white in the light theme, over the dark card in the dark one.
 * A dark surface swallows a wash, so the dark answer carries a little more of the colour.
 */
export function tintOn(hex: string, alpha: number): string {
  return themed(tintOnHex(hex, alpha), tintOnHex(hex, Math.min(1, alpha * 1.25), DARK_SURFACE))
}

/** WCAG relative luminance. */
const luminance = (hex: string) => {
  const [r, g, b] = channels(hex).map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio, 1 (identical) to 21 (black on white). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** The contrast a person can read comfortably: WCAG AA for normal text. */
export const CONTRAST_FLOOR = 4.5

/** Near-black, for text on a light ground. */
export const INK = '#0f172a'

/**
 * How much of its lightness a colour may lose to carry a white label.
 *
 * A mid-tone needs a little — sky-500 takes 25%, amber-500 takes 35% — and a pale one would need
 * most of it: white and lemon both take 55%. That gap is what tells a colour that can be a chip
 * from a colour that has to keep its ground.
 */
const PALE = 0.4

/**
 * A chip's ground and the colour of the words on it.
 *
 * White first, and the ground gives way to get it. A chip is a label, and white on a saturated
 * colour is what a label looks like — but on a strong hue it is also the more legible of the two:
 * near-black on sky-500 measures 6:1 and still reads badly, because the eye cannot focus a blue
 * ground and black words at the same distance, so the letters fizz at the edges. Contrast ratio
 * alone chose black there, which is what "hard to read" was.
 *
 * A colour that would have to lose more than `PALE` of its lightness to carry white is a *pale*
 * colour, and a pale colour is a dark-text one: taking a cream or a lemon down to a mid brown to
 * keep a white label would throw the colour away to keep the convention. Where neither works at
 * that price, the ground keeps giving way until the words are readable — a chip nobody can read is
 * not a chip.
 */
export function chipColors(hex: string): { background: string; color: string } {
  for (let amount = 0; amount <= PALE; amount += 0.05) {
    const background = amount === 0 ? hex : mix(hex, '#000000', amount)
    if (contrastRatio('#ffffff', background) >= CONTRAST_FLOOR) return { background, color: '#ffffff' }
  }
  if (contrastRatio(INK, hex) >= CONTRAST_FLOOR) return { background: hex, color: INK }
  for (let amount = PALE; amount < 0.95; amount += 0.05) {
    const background = mix(hex, '#000000', amount)
    if (contrastRatio('#ffffff', background) >= CONTRAST_FLOOR) return { background, color: '#ffffff' }
  }
  return { background: mix(hex, '#000000', 0.95), color: '#ffffff' }
}

/**
 * The same colour as a *soft* chip: a wash of it, with the hue taken down until its own words are
 * readable on the wash.
 *
 * `chipColors` is the loud version — a solid ground, for a chip that is the subject (a type, a
 * status, the thing a control is about). This is the quiet one, for a chip that is only a mention
 * of something: it keeps the colour, so the vocabulary is still recognisable at a glance, and
 * gives up the weight, so it cannot compete with what the surface is actually saying. The walk is
 * `chipColors`' own — the first shade that reaches the floor — because a colour nobody chose for a
 * background must not decide whether a word can be read.
 */
export function softChipColorsHex(hex: string, theme: 'light' | 'dark' = 'light'): { background: string; color: string } {
  if (theme === 'dark') {
    // The same walk from the other side: a wash over the dark card, and the hue lifted toward
    // white until its words clear the floor.
    const background = tintOnHex(hex, 0.22, DARK_SURFACE)
    for (let alpha = 0.7; alpha >= 0.05; alpha -= 0.05) {
      const color = tintOnHex(hex, alpha, '#ffffff')
      if (contrastRatio(background, color) >= CONTRAST_FLOOR) return { background, color }
    }
    return { background, color: '#ffffff' }
  }
  const background = tintOnHex(hex, 0.16)
  for (let alpha = 0.5; alpha >= 0.05; alpha -= 0.05) {
    const color = tintOnHex(hex, alpha, INK)
    if (contrastRatio(background, color) >= CONTRAST_FLOOR) return { background, color }
  }
  return { background, color: INK }
}

/** The soft chip for a `style`, in whichever theme is drawn. */
export function softChipColors(hex: string): { background: string; color: string } {
  const light = softChipColorsHex(hex, 'light')
  const dark = softChipColorsHex(hex, 'dark')
  return { background: themed(light.background, dark.background), color: themed(light.color, dark.color) }
}

/**
 * Card type tokens for the **Soft Tint + Cap** card face.
 *
 * A card's type is a 3px saturated cap over a softly tinted header strip, not a solid dark
 * band. The known workspace swatches carry the exact token values from the design guide; any
 * other custom colour derives the same shape (a saturated cap, a pale wash, a hairline and
 * contrast-safe text and icon) so a workspace can choose any hue without losing legibility.
 */
export interface CardTypeColors {
  /** The 3px accent cap at the top edge. */
  cap: string
  /** The tinted header strip's background. */
  header: string
  /** The hairline at the bottom of the header strip. */
  headerBorder: string
  /** The uppercase type label. */
  text: string
  /** The type's optional icon. */
  icon: string
}

interface CardTypeColorsHex {
  cap: string
  header: string
  headerBorder: string
  text: string
  icon: string
}

const CARD_TYPE_TOKENS: Record<string, CardTypeColorsHex> = {
  '#0ea5e9': { cap: '#0284c7', header: '#f0f9ff', headerBorder: '#e0f2fe', text: '#0c4a6e', icon: '#0369a1' },
  '#64748b': { cap: '#64748b', header: '#f2f6fa', headerBorder: '#e2e8f0', text: '#334155', icon: '#334155' },
  '#f43f5e': { cap: '#e11d48', header: '#fff1f2', headerBorder: '#ffe4e6', text: '#881337', icon: '#be123c' },
  '#f59e0b': { cap: '#d97706', header: '#fffbeb', headerBorder: '#fef3c7', text: '#78350f', icon: '#b45309' },
}

/** Mix a hue toward ink or paper until its words clear the target contrast on a ground. */
function readableOn(hex: string, ground: string, toward: string, target: number): string {
  for (let amount = 0; amount <= 1; amount += 0.05) {
    const color = mix(hex, toward, amount)
    if (contrastRatio(color, ground) >= target) return color
  }
  return toward
}

function cardTypeLight(hex: string): CardTypeColorsHex {
  const known = CARD_TYPE_TOKENS[hex.toLowerCase()]
  if (known) return known
  const header = tintOnHex(hex, 0.065)
  return {
    cap: chipColors(hex).background,
    header,
    headerBorder: tintOnHex(hex, 0.15),
    text: readableOn(hex, header, '#000000', 7.5),
    icon: readableOn(hex, header, '#000000', 4.8),
  }
}

function cardTypeDark(hex: string): CardTypeColorsHex {
  const header = tintOnHex(hex, 0.18, DARK_SURFACE)
  return {
    cap: mix(hex, '#ffffff', 0.08),
    header,
    headerBorder: tintOnHex(hex, 0.32, DARK_SURFACE),
    text: readableOn(hex, header, '#ffffff', 7.5),
    icon: readableOn(hex, header, '#ffffff', 4.8),
  }
}

/** The Soft Tint + Cap colours for a card type, with a light and dark answer. */
export function cardTypeColors(hex: string): CardTypeColors {
  const light = cardTypeLight(hex)
  const dark = cardTypeDark(hex)
  return {
    cap: themed(light.cap, dark.cap),
    header: themed(light.header, dark.header),
    headerBorder: themed(light.headerBorder, dark.headerBorder),
    text: themed(light.text, dark.text),
    icon: themed(light.icon, dark.icon),
  }
}

/** The Unowned status pill: amber wash, stronger border and dark amber ink. */
export const UNOWNED_STATUS_STYLE = {
  backgroundColor: themed('#fef3c7', tintOnHex('#f59e0b', 0.22, DARK_SURFACE)),
  borderColor: themed('#fcd34d', tintOnHex('#f59e0b', 0.5, DARK_SURFACE)),
  color: themed('#78350f', '#fde68a'),
}

/**
 * The colours a tag is given when it is created from an item rather than from board settings.
 *
 * Somebody who types a new tag is mid-thought and should not have to choose a colour; but every
 * new tag the same grey would make the board's vocabulary unreadable, which is the one thing a
 * tag is for. So they cycle — a default, not a decision: board settings recolours any of them.
 */
export const TAG_PALETTE = ['#0ea5e9', '#8b5cf6', '#f43f5e', '#f59e0b', '#10b981', '#64748b']

/**
 * The presets a vocabulary colour is chosen from, in order.
 *
 * A type, kind or tag is read at a glance on a card, so its colour is a set of distinguishable
 * hues rather than a colour wheel. The names are what a person hears and sees in the picker; the
 * values are what the model stores, and `nextUnusedColor` walks them in this order. Two entries
 * with the same colour stop being tellable apart at a glance, which is why a new word starts from
 * the next free one; past the named presets a fresh hue is generated rather than repeating one.
 */
export interface VocabularySwatch {
  name: string
  value: string
}

export const VOCABULARY_SWATCHES: readonly VocabularySwatch[] = [
  { name: 'Sky', value: '#0ea5e9' },
  { name: 'Violet', value: '#8b5cf6' },
  { name: 'Rose', value: '#f43f5e' },
  { name: 'Amber', value: '#f59e0b' },
  { name: 'Emerald', value: '#10b981' },
  { name: 'Slate', value: '#64748b' },
  { name: 'Indigo', value: '#6366f1' },
  { name: 'Teal', value: '#14b8a6' },
  { name: 'Pink', value: '#ec4899' },
  { name: 'Lime', value: '#84cc16' },
  { name: 'Orange', value: '#f97316' },
  { name: 'Cyan', value: '#06b6d4' },
  { name: 'Red', value: '#ef4444' },
  { name: 'Yellow', value: '#eab308' },
  { name: 'Green', value: '#22c55e' },
  { name: 'Blue', value: '#3b82f6' },
  { name: 'Purple', value: '#a855f7' },
  { name: 'Fuchsia', value: '#d946ef' },
]

/** The same presets as plain values, for the tools that pick the next free one. */
export const VOCABULARY_PALETTE: readonly string[] = VOCABULARY_SWATCHES.map((swatch) => swatch.value)

/** HSL to a hex colour, for the colours past the named palette. */
function hslToHex(hue: number, saturation: number, lightness: number): string {
  const a = saturation * Math.min(lightness, 1 - lightness)
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12
    const value = lightness - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(255 * value)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${channel(0)}${channel(8)}${channel(4)}`
}

/**
 * The first colour in `palette` the workspace is not already using, or a fresh hue beyond it.
 *
 * The comparison is case-insensitive because a colour is a value, not a spelling. A workspace with
 * more colours than the palette still gets one of its own rather than an echo.
 */
export function nextUnusedColor(
  used: Iterable<string>,
  palette: readonly string[] = VOCABULARY_PALETTE,
): string {
  const taken = new Set([...used].map((color) => color.toLowerCase()))
  const free = palette.find((color) => !taken.has(color.toLowerCase()))
  if (free) return free
  for (let hue = 0; hue < 360; hue += 12) {
    const candidate = hslToHex(hue, 0.65, 0.45)
    if (!taken.has(candidate.toLowerCase())) return candidate
  }
  return palette[0] ?? '#64748b'
}

/**
 * The shape of a warning badge, and the colour it wears by tone.
 *
 * One shape for every warning, wherever it is drawn — a card's badge row and the drawer's warnings
 * section read as the same set. Both tones are pale and ringed, because a warning is a sentence
 * beside the work rather than a block over it: the difference is the hue the domain gives it, not
 * the weight of the paint. Risk wears the same rose as a card's own blocked callout; watch wears
 * amber. The palette is `HEALTH_META`'s, so a card, a drawer and the dashboard say the same thing
 * in the same colour.
 */
export const FLAG_BADGE_SHAPE = 'shrink-0 rounded px-1.5 py-0.5 text-micro'

export const FLAG_BADGE: Record<'risk' | 'watch', string> = {
  risk: 'bg-rose-50 font-semibold text-rose-700 ring-1 ring-rose-200',
  watch: 'bg-amber-100 font-medium text-amber-800 ring-1 ring-amber-300',
}

/**
 * The stage palette.
 *
 * One source, because a stage is a colour everywhere it appears — the column's accent, its tint,
 * its count, its dot, a card's pips, a chip on a row — and every map picking its own shade would
 * let the board disagree with itself about what a stage looks like.
 *
 * Six distinct hue families keep the stages distinguishable, including under protanopia,
 * deuteranopia and tritanopia: Slate for Ideas/Backlog, Yellow for Explore, Warm Taupe for Ready
 * to commit, Blue for Committed/Not Started, Orange for In Progress and Emerald for Done. The
 * `--color-stage-*` variables carry Stitch's light and dark accents; the board, Timeline,
 * progress bars and Cumulative Flow diagram share this palette exactly.
 */
export const STAGE_COLOR: Record<Stage, string> = {
  backlog: 'var(--color-stage-ideas, #64748b)',
  ideas: 'var(--color-stage-ideas, #64748b)',
  explore: 'var(--color-stage-explore, #ca8a04)',
  readyToCommit: 'var(--color-stage-ready-to-commit, #78716c)',
  notStarted: 'var(--color-stage-committed, #1d4ed8)',
  committed: 'var(--color-stage-committed, #1d4ed8)',
  inProgress: 'var(--color-stage-in-progress, #c2410c)',
  done: 'var(--color-stage-done, #047857)',
}

/** The concrete light and dark stage accents, for script-computed tints. */
const STAGE_ACCENT_HEX: Record<Stage, { light: string; dark: string }> = {
  backlog: { light: '#64748b', dark: '#94a3b8' },
  ideas: { light: '#64748b', dark: '#94a3b8' },
  explore: { light: '#ca8a04', dark: '#facc15' },
  readyToCommit: { light: '#78716c', dark: '#a8a29e' },
  notStarted: { light: '#1d4ed8', dark: '#60a5fa' },
  committed: { light: '#1d4ed8', dark: '#60a5fa' },
  inProgress: { light: '#c2410c', dark: '#fb923c' },
  done: { light: '#047857', dark: '#34d399' },
}

/** A stage accent as a theme-aware wash, for folded columns and section rails. */
export function stageTint(stage: Stage, alpha: number): string {
  const { light, dark } = STAGE_ACCENT_HEX[stage]
  return themed(tintOnHex(light, alpha), tintOnHex(dark, Math.min(1, alpha * 1.25), DARK_SURFACE))
}

/**
 * The Timeline's stage bar and legend pair.
 *
 * It reuses the root columns' own header tint and dark ink — the same theme variables the board
 * uses — instead of darkening a mid-tone into a muted white-text chip. A stage therefore reads as
 * Ideas slate, Explore yellow, Ready to commit warm taupe, Committed blue, In Progress orange and
 * Done emerald on the board and on the chart, in both themes.
 */
export const STAGE_BAR: Record<Stage, { background: string; color: string; border: string; dot: string }> = {
  backlog: {
    background: 'var(--color-slate-200, #e2e8f0)',
    color: 'var(--color-slate-900, #0f172a)',
    border: STAGE_COLOR.backlog,
    dot: STAGE_COLOR.backlog,
  },
  ideas: {
    background: 'var(--color-slate-200, #e2e8f0)',
    color: 'var(--color-slate-900, #0f172a)',
    border: STAGE_COLOR.ideas,
    dot: STAGE_COLOR.ideas,
  },
  explore: {
    background: 'var(--color-yellow-200, #fef08a)',
    color: 'var(--color-yellow-950, #422006)',
    border: STAGE_COLOR.explore,
    dot: STAGE_COLOR.explore,
  },
  readyToCommit: {
    background: 'var(--color-stone-200, #e7e5e4)',
    color: 'var(--color-stone-800, #292524)',
    border: STAGE_COLOR.readyToCommit,
    dot: STAGE_COLOR.readyToCommit,
  },
  committed: {
    background: 'var(--color-blue-200, #bfdbfe)',
    color: 'var(--color-blue-950, #172554)',
    border: STAGE_COLOR.committed,
    dot: STAGE_COLOR.committed,
  },
  notStarted: {
    background: 'var(--color-blue-200, #bfdbfe)',
    color: 'var(--color-blue-950, #172554)',
    border: STAGE_COLOR.notStarted,
    dot: STAGE_COLOR.notStarted,
  },
  inProgress: {
    background: 'var(--color-orange-200, #fed7aa)',
    color: 'var(--color-orange-950, #431407)',
    border: STAGE_COLOR.inProgress,
    dot: STAGE_COLOR.inProgress,
  },
  done: {
    background: 'var(--color-emerald-200, #a7f3d0)',
    color: 'var(--color-emerald-950, #022c22)',
    border: STAGE_COLOR.done,
    dot: STAGE_COLOR.done,
  },
}

/** Solid-ish chip styling for a stage (used on rows and stage chips). */
export function stageChip(stage: Stage): string {
  // A pale ground with a dark label and a same-hue ring. The earlier mid-weight fills put dark
  // text on a dark background; status is read at a glance in a narrow table cell.
  switch (stage) {
    case 'done':
      return 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-300'
    case 'inProgress':
      return 'bg-orange-50 text-orange-800 ring-1 ring-orange-300'
    case 'notStarted':
    case 'committed':
      return 'bg-blue-50 text-blue-800 ring-1 ring-blue-300'
    case 'backlog':
    case 'ideas':
      return 'bg-slate-100 text-slate-700 ring-1 ring-slate-300'
    case 'explore':
      return 'bg-yellow-50 text-yellow-800 ring-1 ring-yellow-300'
    case 'readyToCommit':
      return 'bg-stone-100 text-stone-800 ring-1 ring-stone-300'
  }
}

/** Small card-symbol dot colour by rollup bucket. */
export const BUCKET_DOT: Record<Stage, string> = {
  backlog: 'bg-slate-400',
  ideas: 'bg-slate-400',
  explore: 'bg-solid-yellow-500',
  readyToCommit: 'bg-stone-500',
  notStarted: 'bg-slate-400',
  committed: 'bg-slate-400',
  inProgress: 'bg-solid-indigo-500',
  done: 'bg-solid-green-600',
}

/** Top accent colour for a top-level column, by workflow stage. */
export const STAGE_ACCENT: Record<Stage, string> = STAGE_COLOR

/**
 * A cards column's own reading: a light ground, a thin stage-coloured edge and a solid header in
 * the stage's hue — a flat fill with no outline, stronger than the column's own ground so the
 * stage reads at a glance, with dark text. Full-strength bars on every column out-shouted the
 * cards they name, and a blocked card or an exceeded WIP limit needs to stand out more than the
 * surrounding layout; full strength is kept for a state — a breach (`WIP_SURFACE.over`).
 *
 * `fold` is the header controls' own ink: the stage's shade on a stage column, slate elsewhere.
 * `info` is the lane-info control's offset shade: a step lighter than the fold ink on each stage,
 * with its own tinted hover ground, so the icon reads as belonging to its column's stage.
 * Every split container header shares the stage header tint, whether it is top-level or nested;
 * its layout glyph and refusal mark it as a group rather than a target.
 */
export const STAGE_COLUMN: Record<
  Stage,
  { surface: string; header: string; count: string; fold: string; info: string }
> = {
  backlog: {
    surface: 'border-discovery-ideas-border bg-discovery-ideas-surface',
    header: 'bg-discovery-ideas-header text-slate-900',
    count: 'bg-surface text-slate-800 ring-1 ring-slate-300',
    fold: 'text-slate-800 hover:bg-slate-400/40 hover:text-slate-950',
    info: 'text-slate-700 hover:bg-slate-400/40 hover:text-slate-950',
  },
  ideas: {
    surface: 'border-discovery-ideas-border bg-discovery-ideas-surface',
    header: 'bg-discovery-ideas-header text-slate-900',
    count: 'bg-surface text-slate-800 ring-1 ring-slate-300',
    fold: 'text-slate-800 hover:bg-slate-400/40 hover:text-slate-950',
    info: 'text-slate-700 hover:bg-slate-400/40 hover:text-slate-950',
  },
  explore: {
    surface: 'border-discovery-explore-border bg-discovery-explore-surface',
    header: 'bg-discovery-explore-header text-yellow-950',
    count: 'bg-surface text-yellow-900 ring-1 ring-yellow-400',
    fold: 'text-yellow-900 hover:bg-yellow-400/50 hover:text-yellow-950',
    info: 'text-yellow-800 hover:bg-yellow-400/50 hover:text-yellow-950',
  },
  readyToCommit: {
    surface: 'border-discovery-ready-border bg-discovery-ready-surface',
    header: 'bg-discovery-ready-header text-stone-800',
    count: 'bg-surface text-stone-800 ring-1 ring-stone-400',
    fold: 'text-stone-800 hover:bg-stone-400/50 hover:text-stone-950',
    info: 'text-stone-700 hover:bg-stone-400/50 hover:text-stone-950',
  },
  committed: {
    surface: 'border-blue-200 bg-blue-50/50',
    header: 'bg-blue-200 text-blue-950',
    count: 'bg-surface text-blue-800 ring-1 ring-blue-300',
    fold: 'text-blue-800 hover:bg-blue-300/60 hover:text-blue-950',
    info: 'text-blue-700 hover:bg-blue-300/60 hover:text-blue-950',
  },
  notStarted: {
    surface: 'border-blue-200 bg-blue-50/50',
    header: 'bg-blue-200 text-blue-950',
    count: 'bg-surface text-blue-800 ring-1 ring-blue-300',
    fold: 'text-blue-800 hover:bg-blue-300/60 hover:text-blue-950',
    info: 'text-blue-700 hover:bg-blue-300/60 hover:text-blue-950',
  },
  inProgress: {
    surface: 'border-orange-200 bg-orange-50/50',
    header: 'bg-orange-200 text-orange-950',
    count: 'bg-surface text-orange-800 ring-1 ring-orange-300',
    fold: 'text-orange-800 hover:bg-orange-300/60 hover:text-orange-950',
    info: 'text-orange-700 hover:bg-orange-300/60 hover:text-orange-950',
  },
  done: {
    surface: 'border-emerald-200 bg-emerald-50/40',
    header: 'bg-emerald-200 text-emerald-950',
    count: 'bg-surface text-emerald-800 ring-1 ring-emerald-300',
    fold: 'text-emerald-800 hover:bg-emerald-300/60 hover:text-emerald-950',
    info: 'text-emerald-700 hover:bg-emerald-300/60 hover:text-emerald-950',
  },
}

/**
 * A Team board's initiatives columns wear a slightly deeper stage tint than its cards columns —
 * header and background both — so the strategic flow reads apart from the delivery flows beneath
 * it without changing a stage's meaning. The role tokens in index.css/dark.css carry the light and
 * dark answers; the rest of the column furniture keeps the stage's contrast-safe ink.
 */
const initiativeBlueColumn: (typeof STAGE_COLUMN)[Stage] = {
  surface: 'border-blue-300 bg-initiative-committed-surface',
  header: 'bg-initiative-committed-header text-blue-950',
  count: 'bg-surface text-blue-900 ring-1 ring-blue-400',
  fold: 'text-blue-900 hover:bg-blue-400/50 hover:text-blue-950',
  info: 'text-blue-800 hover:bg-blue-400/50 hover:text-blue-950',
}

export const INITIATIVE_STAGE_COLUMN: Record<Stage, (typeof STAGE_COLUMN)[Stage]> = {
  ...STAGE_COLUMN,
  committed: initiativeBlueColumn,
  notStarted: initiativeBlueColumn,
  inProgress: {
    surface: 'border-orange-300 bg-initiative-inprogress-surface',
    header: 'bg-initiative-inprogress-header text-orange-950',
    count: 'bg-surface text-orange-900 ring-1 ring-orange-400',
    fold: 'text-orange-900 hover:bg-orange-400/50 hover:text-orange-950',
    info: 'text-orange-900 hover:bg-orange-400/50 hover:text-orange-950',
  },
  done: {
    surface: 'border-emerald-300 bg-initiative-done-surface',
    header: 'bg-initiative-done-header text-emerald-950',
    count: 'bg-surface text-emerald-900 ring-1 ring-emerald-400',
    fold: 'text-emerald-900 hover:bg-emerald-400/50 hover:text-emerald-950',
    info: 'text-emerald-900 hover:bg-emerald-400/50 hover:text-emerald-950',
  },
}

/**
 * The Delivery chart and progress palette, from Google Stitch's Delivery Views colour review:
 * neutral slate for queued/not-started work, confident indigo for work under way and sage green
 * for delivery. The cumulative flow diagram, initiative progress bars, the drawer's Flow split
 * and status pips share it, while board columns and chips keep their six-family stage coding.
 */
export const STAGE_STACK: Record<Stage, string> = {
  backlog: 'var(--color-chart-committed, #94a3b8)',
  ideas: 'var(--color-chart-committed, #94a3b8)',
  explore: STAGE_COLOR.explore,
  readyToCommit: STAGE_COLOR.readyToCommit,
  notStarted: 'var(--color-chart-committed, #94a3b8)',
  committed: 'var(--color-chart-committed, #94a3b8)',
  inProgress: 'var(--color-chart-in-progress, #4f46e5)',
  done: 'var(--color-chart-done, #15803d)',
}

/**
 * A lane body, tinted by the stage it belongs to. The stage is then legible from the
 * column itself rather than from a label — and it is the *column's* stage, so a team
 * splitting a column into cells does not lose it.
 *
 * The three levels of the board, and they are deliberate:
 *
 *   page     `bg-board-ground` — the ground, a touch lighter than slate-300, still a clear
 *                                step below white;
 *   column   these tints     — an object on the ground, still light;
 *   card     `bg-surface`      — the brightest plane, lifted by its shadow.
 *
 * The card is what a person reads, so it is the only pure white on the board. A tint
 * that drifts back towards white takes that away: the columns stop being objects and
 * the cards stop standing out, which is what the board looked like before.
 *
 * Supporting chrome sits on its column rather than becoming a fourth plane. A column
 * header is a translucent shelf over the tint — lighter than a card, never shadowed —
 * and the Add card footer is a label on the tint with no ground of its own. That is the
 * middle weight the board needs: a header repeated per column must not wear the card's
 * treatment (an opaque bar with an edge and a shadow competed with the work), but a bare
 * name on the tint vanished into it. The work is still what the eye catches first.
 */
export const STAGE_SURFACE: Record<Stage, string> = {
  backlog: 'bg-slate-200/80',
  ideas: 'bg-slate-200/80',
  explore: 'bg-yellow-100/70',
  readyToCommit: 'bg-stone-100/70',
  notStarted: 'bg-blue-100/70',
  committed: 'bg-blue-100/70',
  inProgress: 'bg-orange-100/70',
  done: 'bg-emerald-100/70',
}

/**
 * The lane's count, as a pill at the header's right edge.
 *
 * A count is a label, not an alarm — so it is a soft wash of the stage colour with the stage's own
 * deep text, rather than a solid block of it. The column's accent bar and tint already say which
 * stage it is; the pill only says how many are in it.
 */
export const STAGE_PILL: Record<Stage, string> = {
  backlog: 'bg-slate-200/80 text-slate-700 ring-1 ring-slate-300/70',
  ideas: 'bg-slate-200/80 text-slate-700 ring-1 ring-slate-300/70',
  explore: 'bg-yellow-100 text-yellow-700 ring-1 ring-yellow-200',
  readyToCommit: 'bg-stone-100 text-stone-800 ring-1 ring-stone-200',
  notStarted: 'bg-blue-100 text-blue-700 ring-1 ring-blue-200',
  committed: 'bg-blue-100 text-blue-700 ring-1 ring-blue-200',
  inProgress: 'bg-orange-100 text-orange-700 ring-1 ring-orange-200',
  done: 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200',
}

/** The dot that marks a lane's stage in its header. */
export const STAGE_DOT: Record<Stage, string> = {
  backlog: 'bg-solid-slate-500',
  ideas: 'bg-solid-slate-500',
  explore: 'bg-solid-yellow-500',
  readyToCommit: 'bg-stone-500',
  notStarted: 'bg-solid-blue-500',
  committed: 'bg-solid-blue-500',
  inProgress: 'bg-solid-orange-500',
  done: 'bg-solid-emerald-600',
}

/**
 * The dot a row wears for an item's standing — done, under way, or not yet. `statusOf`'s three
 * answers, in the three colours the ramp gives them and the grey it starts from.
 */
export function statusDot(status: { resolved: boolean; started: boolean }): string {
  return status.resolved ? 'bg-solid-green-600' : status.started ? 'bg-solid-indigo-500' : 'bg-slate-400'
}

/**
 * A WIP count, in the column header.
 *
 * A full column is a normal state — it means the team is working at the limit it chose — so the
 * pill is a quiet step up from the plain count, not an alarm. Only going over the limit is a
 * breach, and that is where the board uses the rose warning language.
 */
export const WIP_PILL = {
  over: 'bg-surface text-rose-700 ring-1 ring-rose-200',
  at: 'bg-surface text-amber-900 ring-1 ring-amber-300',
} as const

/**
 * The column's own reading of its limit, by state.
 *
 * **Over** is a breach and is drawn in things this board uses nowhere else — a hazard-striped
 * header, a solid title bar, a darker sentence beneath it and a glow around the whole column.
 * **At** is not a breach: the stage colour, border and ground stay exactly as they were, with a
 * quiet neutral pill and one muted line saying the next card would exceed the limit.
 *
 * `lane` is the top-level column (ground and edge), `cell` the body of a nested cell, `header`
 * the title bar and its edge, `rule` the sentence strip beneath it, `hazard` the tape's gradient,
 * and `label` the sentence.
 */
export const WIP_SURFACE = {
  over: {
    // A neutral ground, not a rose wash: a blocked card is `bg-rose-50`, and on a rose-tinted
    // column it all but disappeared. The breach says itself with the edge, the tape and the words.
    lane:
      'border-2 border-rose-400 bg-surface/50 shadow-[0_0_0_1px_rgba(225,29,72,0.2),0_4px_12px_rgba(225,29,72,0.06)]',
    cell: 'border-2 border-rose-400 bg-surface/50',
    header: 'border border-rose-300 bg-solid-rose-600 text-white shadow-sm',
    stripe: 'bg-solid-rose-600 text-white',
    hazard:
      'repeating-linear-gradient(-45deg, rgba(255,255,255,0.22) 0 8px, rgba(0,0,0,0.12) 8px 16px)',
    rule: 'border-rose-500/50 bg-solid-rose-700 text-white',
    label: 'Over WIP limit',
  },
  at: {
    lane: '',
    cell: '',
    header: '',
    stripe: '',
    hazard: '',
    rule: 'border-amber-300/70 bg-amber-50 text-amber-800',
    label: 'At limit',
  },
} as const

/**
 * The accent a board's initiative surfaces wear. It follows the band badge so the
 * board type reads from the work itself: Team = green, Program = blue,
 * Portfolio = violet.
 */
/**
 * The external-dependencies workflow's header ground. It is a lens over other boards' work, not a
 * third lane tree, so it wears its own warm shelf rather than the neutral one every board flow shares.
 */
export const BOUNDARY_WORKFLOW_HEADER = 'border-amber-300 bg-amber-100'

export const BAND_ACCENT: Record<
  BoardBand,
  {
    section: string
    header: string
    subtitle: string
    column: string
    columnHeader: string
    columnCount: string
    /** The dot that opens a workflow's section bar. */
    dot: string
    /** The rule under a workflow's section bar. */
    rule: string
  }
> = {
  team: {
    section: 'border-emerald-300 bg-emerald-50/60',
    header: 'border-emerald-300 bg-solid-emerald-800',
    subtitle: 'text-white/80',
    column: 'border-emerald-200 bg-emerald-50/70',
    columnHeader: 'bg-solid-emerald-700 text-white',
    columnCount: 'text-white/80',
    dot: 'bg-solid-emerald-600',
    rule: 'border-emerald-200',
  },
  program: {
    section: 'border-sky-300 bg-sky-50/60',
    header: 'border-sky-300 bg-solid-sky-800',
    subtitle: 'text-white/80',
    column: 'border-sky-200 bg-sky-50/70',
    columnHeader: 'bg-solid-sky-700 text-white',
    columnCount: 'text-white/80',
    dot: 'bg-solid-sky-600',
    rule: 'border-sky-200',
  },
  portfolio: {
    section: 'border-violet-300 bg-violet-50/60',
    header: 'border-violet-300 bg-solid-violet-800',
    subtitle: 'text-white/80',
    column: 'border-violet-200 bg-violet-50/70',
    columnHeader: 'bg-solid-violet-700 text-white',
    columnCount: 'text-white/80',
    dot: 'bg-solid-violet-600',
    rule: 'border-violet-200',
  },
}
