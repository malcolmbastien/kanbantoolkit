import { Bot } from 'lucide-react'
import { agentProviderFor } from '@/lib/agentIcons'
import { cn } from '@/lib/utils'

/**
 * The small visual mark for the provider an agent token was named after. The name is free text,
 * so an unrecognised token keeps a generic agent glyph rather than inventing a brand.
 */
export function AgentProviderIcon({ name, className }: { name: string; className?: string }) {
  const provider = agentProviderFor(name)
  return (
    <span
      data-agent-provider={provider?.id ?? 'generic'}
      title={provider?.label ?? `Agent: ${name}`}
      className={cn(
        'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-surface ring-1 ring-slate-200',
        className,
      )}
    >
      {provider ? (
        <img
          src={provider.icon}
          alt=""
          aria-hidden
          className="h-3 w-3 object-contain"
          referrerPolicy="no-referrer"
        />
      ) : (
        <Bot size={11} className="text-slate-600" aria-hidden />
      )}
    </span>
  )
}

/** "via OpenCode" as a compact pill-like label with the provider's mark. */
export function AgentVia({ name, className }: { name: string; className?: string }) {
  return (
    <span
      data-agent-via={name}
      className={cn('inline-flex items-center gap-1 text-micro text-slate-500', className)}
    >
      <AgentProviderIcon name={name} />
      <span>
        via <span className="font-medium text-slate-700">{name}</span>
      </span>
    </span>
  )
}
