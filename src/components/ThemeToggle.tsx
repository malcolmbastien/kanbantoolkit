import { Monitor, Moon, Sun } from 'lucide-react'
import { cn } from '@/lib/utils'
import { THEME_LABEL, nextThemePreference, type ThemePreference } from '@/domain/theme'
import { setThemePreference, useThemePreference } from '@/lib/theme'
import { SheetItem } from './Sheet'

const ICON: Record<ThemePreference, typeof Sun> = { system: Monitor, light: Sun, dark: Moon }

/**
 * Light, dark, or whatever the device says.
 *
 * One button that steps through the three answers, because the choice is made once and then left
 * alone: a menu would be a second click for a setting nobody visits twice. The icon is the answer
 * in force and the name says both that and what the next press does, so the control is readable
 * without trying it.
 */
export function ThemeToggle({ variant = 'icon', onChosen, className }: { variant?: 'icon' | 'menu' | 'sheet'; onChosen?: () => void; className?: string }) {
  const preference = useThemePreference()
  const next = nextThemePreference(preference)
  const Icon = ICON[preference]
  const label = `Appearance: ${THEME_LABEL[preference]}. Switch to ${THEME_LABEL[next]}`
  const press = () => {
    setThemePreference(next)
    onChosen?.()
  }

  if (variant === 'sheet') {
    // The phone's More: the sheet stays open, so the answer can be read and stepped again.
    return (
      <SheetItem icon={<Icon size={20} className="text-slate-600" aria-hidden />} label={`Appearance: ${THEME_LABEL[preference]}`} onSelect={press} />
    )
  }

  if (variant === 'menu') {
    return (
      <button
        type="button"
        role="menuitem"
        data-theme-toggle
        data-theme-preference={preference}
        onClick={press}
        className={cn('tap flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-meta transition hover:bg-slate-100', className)}
      >
        <Icon size={13} className="shrink-0 text-slate-500" aria-hidden /> Appearance: {THEME_LABEL[preference]}
      </button>
    )
  }

  return (
    <button
      type="button"
      data-theme-toggle
      data-theme-preference={preference}
      onClick={press}
      aria-label={label}
      title={label}
      className={cn(
        'tap h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-surface text-slate-600 transition hover:border-slate-300 hover:text-slate-900',
        className,
      )}
    >
      <Icon size={14} aria-hidden />
    </button>
  )
}
