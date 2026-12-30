import { describe, expect, it } from 'vitest'
import { CONTRAST_FLOOR, DARK_SURFACE, STAGE_COLOR, STAGE_STACK, chipColors, contrastRatio, softChipColors, softChipColorsHex, TAG_PALETTE, themed, tintOn, tintOnHex } from './colors'
import darkCss from '../dark.css?raw'
import indexCss from '../index.css?raw'
import { cn } from './utils'
import { createFixture } from '../domain/fixture'

/**
 * Every `.tsx` under `src` as source text — globbed rather than walked, so a file added later
 * cannot sidestep the guard and the browser build keeps its own set of types.
 */
const SOURCES = import.meta.glob('/src/**/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

/** Every source that can hold a class name: components, and the constants they share. */
const CLASS_SOURCES = import.meta.glob('/src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

describe('legibility', () => {
  it('takes every font size from the scale', () => {
    // The scale is in `@theme` in index.css. A `text-[Npx]` is a size nobody chose, which is
    // how the interface drifted down to 8px in the first place. Five steps and nothing below
    // `micro` is a rule only if something enforces it.
    const offenders = Object.entries(SOURCES).flatMap(([file, text]) =>
      text
        .split('\n')
        .map((line, n) => ({ line, n: n + 1 }))
        .filter(({ line }) => /text-\[\d+px\]/.test(line))
        .map(({ n }) => `${file}:${n}`),
    )
    expect(offenders).toEqual([])
  })

  it('keeps a view header readable: its own ink on its own ground', () => {
    // The Objectives header was a dark strip with grey text on it. Slate-600 on slate-800 is
    // 1.9:1, against this app's own 4.5 floor — which is what "hard to read" meant. The light
    // header it became reads at the pairs below, checked rather than assumed.
    const VIOLET_50 = '#f5f3ff'
    const pairs = [
      ['the title', '#1e293b'],
      ['the eyebrow', '#6d28d9'],
      ['the explanation', '#475569'],
    ] as const
    for (const [what, ink] of pairs) {
      expect(contrastRatio(ink, VIOLET_50), what).toBeGreaterThanOrEqual(CONTRAST_FLOOR)
    }
    // …and the strip it replaced, kept here as the reason it went.
    expect(contrastRatio('#475569', '#1e293b')).toBeLessThan(CONTRAST_FLOOR)
  })

  it('composites a card tint to a colour, not a filter', () => {
    // The card face was the type colour at 10% alpha, so it took the colour of whatever column
    // it sat in — the same card read slate in Backlog, indigo in In Progress and emerald in
    // Done. A tint has to be a colour.
    const tint = tintOnHex('#0ea5e9', 0.1)
    expect(tint).toBe('#e7f6fd')
    expect(tint).not.toMatch(/rgba?\(/)
  })

  it('gives a tint a light answer and a dark one, each a colour', () => {
    // A tint over white is the wrong colour on a dark card, so a style carries both and the
    // theme's switch picks one.
    const tint = tintOn('#0ea5e9', 0.1)
    expect(tint).toBe(themed('#e7f6fd', tintOnHex('#0ea5e9', 0.125, DARK_SURFACE)))
    expect(tint).not.toMatch(/rgba?\(/)
  })

  it('names a role where a colour would mean two things in the dark theme', () => {
    // The dark theme redefines what a step means, so a class has to say what it is *for*. A
    // `bg-white` card stays white on a dark board; an indigo-600 button under white words turns
    // pale when indigo-600 becomes ink; a `dark:` variant is a second answer the next component
    // will forget. Each has a token that says the role: surface, solid-*, and none at all.
    const rules: [RegExp, string][] = [
      [/(?<![\w-])bg-white(?![\w/-])/, 'bg-white is a surface: bg-surface'],
      [/(?<![\w-])bg-(?:slate|indigo|rose|amber|emerald|violet|sky|blue|red|green|teal|yellow|orange|purple|cyan|pink)-(?:[5-9]00|950)(?![\w/-])/, 'a fill under white words: bg-solid-*'],
      [/(?<![\w-])dark:[a-z[]/, 'no dark: variant — the theme redefines the step'],
    ]
    const offenders = Object.entries(CLASS_SOURCES)
      .filter(([file]) => !file.endsWith('.test.ts'))
      .flatMap(([file, text]) =>
        text.split('\n').flatMap((line, n) => rules.filter(([rule]) => rule.test(line)).map(([, why]) => `${file}:${n + 1} ${why}`)),
      )
    expect(offenders.slice(0, 10)).toEqual([])
  })

  it('composites a dark tint onto the surface the dark theme draws', () => {
    // A tint is mixed in script, so the script carries its own copy of the dark surface. Two
    // copies of one colour drift apart the first time the stylesheet is tuned, and a chip mixed
    // onto the old surface is a patch of the wrong grey on every card.
    const surface = /\.dark\s*\{[^}]*?--color-surface:\s*oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)/.exec(darkCss)
    expect(surface, 'the dark surface is an oklch() in dark.css').not.toBeNull()
    const [l, c, h] = surface!.slice(1).map(Number)
    const a = c * Math.cos((h * Math.PI) / 180)
    const b = c * Math.sin((h * Math.PI) / 180)
    const lms = [l + 0.3963377774 * a + 0.2158037573 * b, l - 0.1055613458 * a - 0.0638541728 * b, l - 0.0894841775 * a - 1.291485548 * b].map((v) => v ** 3)
    const linear = [
      4.0767416621 * lms[0] - 3.3077115913 * lms[1] + 0.2309699292 * lms[2],
      -1.2684380046 * lms[0] + 2.6097574011 * lms[1] - 0.3413193965 * lms[2],
      -0.0041960863 * lms[0] - 0.7034186147 * lms[1] + 1.707614701 * lms[2],
    ]
    const srgb = linear.map((v) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)))
    const script = [1, 3, 5].map((at) => parseInt(DARK_SURFACE.slice(at, at + 2), 16))
    srgb.forEach((channel, at) => expect(Math.abs(channel - script[at]), `${srgb} against ${script}`).toBeLessThanOrEqual(1))
  })

  it('keeps the dark card surface clearly above its ground and column washes', () => {
    const token = (name: string): string => {
      const match = new RegExp(`--color-${name}:\\s*oklch\\(([\\d.]+) ([\\d.]+) ([\\d.]+)\\);`).exec(darkCss)
      expect(match, `dark.css defines --color-${name}`).not.toBeNull()
      const [l, c, h] = match!.slice(1).map(Number)
      const a = c * Math.cos((h * Math.PI) / 180)
      const b = c * Math.sin((h * Math.PI) / 180)
      const lms = [l + 0.3963377774 * a + 0.2158037573 * b, l - 0.1055613458 * a - 0.0638541728 * b, l - 0.0894841775 * a - 1.291485548 * b].map((v) => v ** 3)
      const rgb = [4.0767416621 * lms[0] - 3.3077115913 * lms[1] + 0.2309699292 * lms[2], -1.2684380046 * lms[0] + 2.6097574011 * lms[1] - 0.3413193965 * lms[2], -0.0041960863 * lms[0] - 0.7034186147 * lms[1] + 1.707614701 * lms[2]].map((v) =>
        Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)),
      )
      return '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('')
    }
    const blend = (front: string, back: string, alpha: number): string => {
      const channel = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16)
      const out = [1, 3, 5].map((at) => Math.round(channel(front, at) * alpha + channel(back, at) * (1 - alpha)))
      return '#' + out.map((v) => v.toString(16).padStart(2, '0')).join('')
    }
    const surface = token('surface')
    const ground = token('ground')
    // The dark theme's column surfaces, in the same tokens the board draws: Discovery uses its
    // warm-canvas role tokens (solid composites of Stitch's translucent fills), while Delivery
    // uses the Slate, Indigo and Green families at their column washes.
    const hexToken = (name: string): string => {
      const match = new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6});`).exec(darkCss)
      expect(match, `dark.css defines --color-${name}`).not.toBeNull()
      return match![1]
    }
    const columns = [
      ['Ideas', hexToken('discovery-ideas-surface')],
      ['Explore', hexToken('discovery-explore-surface')],
      ['Ready to commit', hexToken('discovery-ready-surface')],
      ['Committed', blend(token('slate-50'), ground, 0.6)],
      ['In Progress', blend(token('indigo-50'), ground, 0.6)],
      ['Done', blend(token('green-50'), ground, 0.6)],
    ] as const
    expect(contrastRatio(surface, ground), 'card over the dark ground').toBeGreaterThanOrEqual(1.3)
    for (const [stage, column] of columns) {
      expect(contrastRatio(surface, column), `card over the ${stage} column`).toBeGreaterThanOrEqual(1.2)
    }
  })

  it('keeps the Discovery column headers and controls readable on warm paper', () => {
    const pairs: Array<[string, string, string]> = [
      ['Ideas header ink', '#2e1065', '#e9d5ff'],
      ['Ideas fold ink', '#5b21b6', '#e9d5ff'],
      ['Ideas info ink', '#6d28d9', '#e9d5ff'],
      ['Explore header ink', '#451a03', '#fde68a'],
      ['Explore fold ink', '#78350f', '#fde68a'],
      ['Explore info ink', '#92400e', '#fde68a'],
      ['Ready header ink', '#292524', '#e7e5e4'],
      ['Ready fold ink', '#292524', '#e7e5e4'],
      ['Ready info ink', '#44403c', '#e7e5e4'],
    ]
    for (const [name, ink, ground] of pairs) {
      expect(contrastRatio(ink, ground), name).toBeGreaterThanOrEqual(CONTRAST_FLOOR)
    }
    expect(indexCss).toMatch(/--color-discovery-ideas-surface:\s*#faf5ff;/)
    expect(indexCss).toMatch(/--color-discovery-ideas-header:\s*#e9d5ff;/)
    expect(indexCss).toMatch(/--color-discovery-ideas-border:\s*#a855f7;/)
    expect(indexCss).toMatch(/--color-discovery-explore-surface:\s*#fffbeb;/)
    expect(indexCss).toMatch(/--color-discovery-explore-header:\s*#fde68a;/)
    expect(indexCss).toMatch(/--color-discovery-explore-border:\s*#f59e0b;/)
    expect(indexCss).toMatch(/--color-discovery-ready-surface:\s*#f5f5f4;/)
    expect(indexCss).toMatch(/--color-discovery-ready-header:\s*#e7e5e4;/)
    expect(indexCss).toMatch(/--color-discovery-ready-border:\s*#78716c;/)
    expect(darkCss).toMatch(/--color-discovery-ideas-surface:\s*#231636;/)
    expect(darkCss).toMatch(/--color-discovery-ideas-border:\s*#6b21a8;/)
    expect(darkCss).toMatch(/--color-discovery-explore-surface:\s*#2c1a0f;/)
    expect(darkCss).toMatch(/--color-discovery-explore-border:\s*#92400e;/)
    expect(darkCss).toMatch(/--color-discovery-ready-surface:\s*#1c1917;/)
    expect(darkCss).toMatch(/--color-discovery-ready-header:\s*#292524;/)
    expect(darkCss).toMatch(/--color-discovery-ready-border:\s*#57534e;/)
  })

  it('keeps the Discovery sub-nav ink readable on its warm bar in both themes', () => {
    const pairs: Array<[string, string, string]> = [
      ['light bar ink', '#44403c', '#f7f4ec'],
      ['light mode pill ink', '#44403c', '#ede8dc'],
      ['dark bar ink', '#e7e2d8', '#24211d'],
      ['dark mode pill ink', '#d6cfc2', '#332e28'],
      ['light active control', '#ffffff', '#44403c'],
      ['dark active control', '#24211d', '#d6cfc2'],
    ]
    for (const [name, ink, ground] of pairs) {
      expect(contrastRatio(ink, ground), name).toBeGreaterThanOrEqual(CONTRAST_FLOOR)
    }
    expect(darkCss).toMatch(/--color-discovery-bar:\s*#24211d;/)
    expect(darkCss).toMatch(/--color-discovery-bar-ink:\s*#e7e2d8;/)
  })

  it('defines the six stage accent tokens in both themes', () => {
    // Stitch's unified six-stage palette is the one source for accents: Ideas plum/violet,
    // Explore amber, Ready to commit warm taupe, Committed slate, In Progress indigo and Done
    // green. Inline stage marks use these variables so light and dark resolve without a second
    // palette in script.
    const accents = [
      ['ideas', 'ideas', '#7e22ce', '#c084fc'],
      ['explore', 'explore', '#b45309', '#fbbf24'],
      ['ready-to-commit', 'readyToCommit', '#78716c', '#a8a29e'],
      ['committed', 'committed', '#64748b', '#94a3b8'],
      ['in-progress', 'inProgress', '#4f46e5', '#818cf8'],
      ['done', 'done', '#15803d', '#4ade80'],
    ] as const
    for (const [name, stage, light, dark] of accents) {
      expect(indexCss, `light ${name}`).toMatch(new RegExp(`--color-stage-${name}:\\s*${light};`))
      expect(darkCss, `dark ${name}`).toMatch(new RegExp(`--color-stage-${name}:\\s*${dark};`))
      expect(STAGE_COLOR[stage], `light ${name}`).toBe(`var(--color-stage-${name}, ${light})`)
    }
  })

  it('uses Stitch unified six-stage palette with lighter progress segment tones', () => {
    // Progress bars, pips and chart marks use the same six stage families as the columns, in the
    // lighter segment tone Stitch calibrated for progress over pale surfaces. Six families stay
    // unique across both boards: Discovery violet/amber/taupe, Delivery slate/indigo/green.
    expect(STAGE_STACK.ideas).toBe('var(--color-chart-ideas, #a855f7)')
    expect(STAGE_STACK.explore).toBe('var(--color-chart-explore, #f59e0b)')
    expect(STAGE_STACK.readyToCommit).toBe('var(--color-chart-ready-to-commit, #a8a29e)')
    expect(STAGE_STACK.committed).toBe('var(--color-chart-committed, #94a3b8)')
    expect(STAGE_STACK.inProgress).toBe('var(--color-chart-in-progress, #6366f1)')
    expect(STAGE_STACK.done).toBe('var(--color-chart-done, #22c55e)')
    expect(
      new Set([
        STAGE_COLOR.ideas,
        STAGE_COLOR.explore,
        STAGE_COLOR.readyToCommit,
        STAGE_COLOR.committed,
        STAGE_COLOR.inProgress,
        STAGE_COLOR.done,
      ]).size,
    ).toBe(6)
    for (const [name, light, dark] of [
      ['ideas', '#a855f7', '#c084fc'],
      ['explore', '#f59e0b', '#fbbf24'],
      ['ready-to-commit', '#a8a29e', '#78716c'],
      ['committed', '#94a3b8', '#64748b'],
      ['in-progress', '#6366f1', '#818cf8'],
      ['done', '#22c55e', '#4ade80'],
    ] as const) {
      expect(indexCss, `light segment ${name}`).toMatch(new RegExp(`--color-chart-${name}:\\s*${light};`))
      expect(darkCss, `dark segment ${name}`).toMatch(new RegExp(`--color-chart-${name}:\\s*${dark};`))
    }
    for (const [name, light, dark] of [
      ['track', '#e2e8f0', '#334155'],
      ['grid', '#f1f5f9', '#1e293b'],
      ['axis', '#64748b', '#94a3b8'],
    ] as const) {
      expect(indexCss, `light ${name}`).toMatch(new RegExp(`--color-chart-${name}:\\s*${light};`))
      expect(darkCss, `dark ${name}`).toMatch(new RegExp(`--color-chart-${name}:\\s*${dark};`))
    }
    // The three Delivery progress marks stay distinguishable on light and dark surfaces.
    for (const [ink, ground] of [['#94a3b8', '#ffffff'], ['#6366f1', '#ffffff'], ['#22c55e', '#ffffff'], ['#64748b', '#272e39'], ['#818cf8', '#272e39'], ['#4ade80', '#272e39']] as const) {
      expect(contrastRatio(ink, ground)).toBeGreaterThanOrEqual(2.2)
    }
  })

  it('keeps a scale size when a colour is merged alongside it', () => {
    // `cn` is tailwind-merge, which keeps the last class of each group. A size it does not
    // know is taken for a text colour and dropped as soon as a colour follows — a silent
    // 12px to 16px, and the reason two counters of the same thing came out different sizes.
    for (const size of ['text-micro', 'text-meta', 'text-body', 'text-title', 'text-heading', 'text-display']) {
      expect(cn(size, 'text-slate-600'), size).toBe(`${size} text-slate-600`)
    }
  })

  it('keeps secondary text above the floor on every ground it sits on', () => {
    // slate-600 is the lightest grey allowed for text. slate-500 and lighter are for icons,
    // dividers and disabled states — which is the whole point of having a floor, because
    // slate-500 on a tinted column is 3.9:1 and on slate-100 it is 4.3:1, both below it.
    const grounds = {
      white: '#ffffff',
      'slate-50 — the item panel': '#f8fafc',
      'violet-50 — the ideas column': '#faf5ff',
      'amber-50 — the explore column': '#fffbeb',
      'stone-100 — the ready to commit column': '#f5f5f4',
      'slate-50 — the committed column': '#f8fafc',
      'indigo-50 — the in-progress column': '#eef2ff',
      'green-50 — the done column': '#f0fdf4',
      'slate-100 — the workspace ground': '#f1f5f9',
      'slate-200 — the workspace ground, behind the section labels': '#e2e8f0',
    }
    const text = '#475569' // slate-600
    for (const [name, ground] of Object.entries(grounds)) {
      expect(contrastRatio(text, ground), `slate-600 on ${name}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR)
    }
  })

  it('keeps the chips and hints added since readable on their own grounds', () => {
    // Contrast is not a property of a theme, it is a property of each pair — so every pair a
    // later round introduced is listed here: a health badge, a palette row, a metrics figure.
    const pairs: [string, string, string][] = [
      ['at-risk chip', '#be123c', '#ffe4e6'], // rose-700 on rose-100
      ['watch chip', '#92400e', '#fef3c7'], // amber-800 on amber-100
      ['on-track chip', '#047857', '#ecfdf5'], // emerald-700 on emerald-50
      ['risk flag', '#be123c', '#fff1f2'], // rose-700 on rose-50
      ['watch flag', '#92400e', '#fffbeb'], // amber-800 on amber-50
      ['delivered figure', '#047857', '#ffffff'], // emerald-700 on white
      ['palette row, active', '#1e293b', '#eef2ff'], // slate-800 on indigo-50
      ['palette hint', '#475569', '#ffffff'],
      ['palette footer', '#475569', '#f8fafc'],
      ['metrics note', '#475569', '#ffffff'],
    ]
    for (const [name, color, background] of pairs) {
      expect(contrastRatio(color, background), name).toBeGreaterThanOrEqual(CONTRAST_FLOOR)
    }
  })

  it('gives every dialog and region a name', () => {
    // A region with no name is a landmark a screen reader cannot announce; a dialog with no
    // name is a question with no question in it. The check reads the element's own tag, so a
    // label on the element *next* to it cannot stand in for the one that is missing.
    const offenders: string[] = []
    for (const [file, text] of Object.entries(SOURCES)) {
      for (const role of ['dialog', 'region']) {
        const needle = `role="${role}"`
        for (let i = text.indexOf(needle); i !== -1; i = text.indexOf(needle, i + 1)) {
          const open = text.lastIndexOf('<', i)
          const close = text.indexOf('>', i)
          const element = open === -1 || close === -1 ? '' : text.slice(open, close + 1)
          if (!/aria-label|aria-labelledby/.test(element)) offenders.push(`${file}: role="${role}"`)
        }
      }
    }
    expect(offenders).toEqual([])
  })

  it('keeps a tag readable on every tag colour, including the ones nobody would choose', () => {
    // A tag's colour comes from the palette, from board settings, or from whatever somebody typed
    // into the field — so the soft chip cannot assume a sensible hue. These are the cases that
    // break a formula which assumed a mid-tone: white and yellow are both far too light to carry
    // their own words, and each has to be taken down until it can.
    for (const hex of [...TAG_PALETTE, '#ffffff', '#ffff00', '#000000']) {
      for (const theme of ['light', 'dark'] as const) {
        const { background, color } = softChipColorsHex(hex, theme)
        expect(contrastRatio(color, background), `${hex} ${theme}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR)
      }
    }
    // …and it is the soft one: a wash, not the solid ground `chipColors` gives the same colour.
    expect(softChipColorsHex('#f43f5e').background).not.toBe(chipColors('#f43f5e').background)
    // What a style receives is both answers, behind the theme's switch.
    expect(softChipColors('#f43f5e').background).toContain('var(--theme-dark,')
  })

  it('keeps a chip readable on any colour at all, and prefers white on a strong one', () => {
    // The walk down to white is a rule about every colour, not about this palette — a board can be
    // given any colour somebody likes — so the guard is the whole space, sampled.
    const offenders: string[] = []
    for (let r = 0; r <= 255; r += 17) {
      for (let g = 0; g <= 255; g += 17) {
        for (let b = 0; b <= 255; b += 17) {
          const hex = '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')
          const { background, color } = chipColors(hex)
          if (contrastRatio(color, background) < CONTRAST_FLOOR) offenders.push(`${hex} → ${color} on ${background}`)
        }
      }
    }
    expect(offenders.slice(0, 5)).toEqual([])

    // The case that started this: near-black on sky-500 measured 6:1 and still read badly, because
    // a blue ground and black words cannot be focused at the same distance. A strong colour takes
    // white, and the ground gives way to get it.
    expect(chipColors('#0ea5e9').color).toBe('#ffffff')
    expect(chipColors('#0ea5e9').background).not.toBe('#0ea5e9')
    expect(chipColors('#f59e0b').color).toBe('#ffffff')
    // A pale one keeps its own ground, because the price of white is the colour itself.
    expect(chipColors('#ffff00').color).not.toBe('#ffffff')
    expect(chipColors('#ffff00').background).toBe('#ffff00')
  })

  it('keeps a type chip readable on every type colour', () => {
    // White on sky-500 is 2.8:1 and on amber-500 it is 2.2:1 — the chips were picked by a
    // brightness guess rather than by contrast, and the guess was wrong for both.
    for (const type of createFixture().issueTypes) {
      const { background, color } = chipColors(type.color)
      expect(contrastRatio(color, background), `${type.name} ${type.color}`).toBeGreaterThanOrEqual(CONTRAST_FLOOR)
    }
  })
})
