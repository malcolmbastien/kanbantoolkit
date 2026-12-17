import { describe, expect, it } from 'vitest'
import { agentProviderFor } from './agentIcons'

describe('agent provider icons', () => {
  it('recognises common agent names, case and punctuation included', () => {
    expect(agentProviderFor('Claude Code')?.id).toBe('claude-code')
    expect(agentProviderFor('claude_code')?.id).toBe('claude-code')
    expect(agentProviderFor('Anthropic')?.id).toBe('claude')
    expect(agentProviderFor('OpenAI Codex')?.id).toBe('codex')
    expect(agentProviderFor('ChatGPT')?.id).toBe('openai')
    expect(agentProviderFor('OpenCode')?.id).toBe('opencode')
    expect(agentProviderFor('GitHub Copilot')?.id).toBe('copilot')
    expect(agentProviderFor('Windsurf')?.id).toBe('windsurf')
  })

  it('falls back to no provider for a plain or unrecognised name', () => {
    expect(agentProviderFor('nightly export')).toBeUndefined()
    expect(agentProviderFor('')).toBeUndefined()
  })
})
