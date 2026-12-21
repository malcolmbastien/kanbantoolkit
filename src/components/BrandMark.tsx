import { cn } from '@/lib/utils'

/**
 * The product's one brand mark: the same `/favicon.svg` the browser tab and the public site wear,
 * so the app bar, the phone bar and the sign-in door cannot drift from the favicon.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <img
      src="/favicon.svg"
      alt=""
      aria-hidden="true"
      draggable={false}
      className={cn('shrink-0', className)}
    />
  )
}
