/**
 * Visual marks for the agent providers people name their tokens after.
 *
 * The token name is free text, so the provider is a guess from that name and never a permission
 * claim: an unrecognised name keeps the generic agent mark. Icons are bundled from
 * @lobehub/icons-static-svg (MIT) as Vite assets so no remote request is made.
 */
import claudeCodeIcon from '@/assets/agent-icons/claude-code.svg?url'
import claudeIcon from '@/assets/agent-icons/claude.svg?url'
import codexIcon from '@/assets/agent-icons/codex.svg?url'
import openaiIcon from '@/assets/agent-icons/openai.svg?url'
import opencodeIcon from '@/assets/agent-icons/opencode.svg?url'
import copilotIcon from '@/assets/agent-icons/copilot.svg?url'
import cursorIcon from '@/assets/agent-icons/cursor.svg?url'
import windsurfIcon from '@/assets/agent-icons/windsurf.svg?url'
import clineIcon from '@/assets/agent-icons/cline.svg?url'
import devinIcon from '@/assets/agent-icons/devin.svg?url'
import rooCodeIcon from '@/assets/agent-icons/roo-code.svg?url'
import kiloCodeIcon from '@/assets/agent-icons/kilo-code.svg?url'
import gooseIcon from '@/assets/agent-icons/goose.svg?url'
import ampIcon from '@/assets/agent-icons/amp.svg?url'
import openhandsIcon from '@/assets/agent-icons/openhands.svg?url'
import kiroIcon from '@/assets/agent-icons/kiro.svg?url'
import qwenIcon from '@/assets/agent-icons/qwen.svg?url'

export interface AgentProvider {
  id: string
  label: string
  icon: string
}

const PROVIDERS: Array<AgentProvider & { match: RegExp }> = [
  { id: 'claude-code', label: 'Claude Code', icon: claudeCodeIcon, match: /\bclaude code\b/ },
  { id: 'claude', label: 'Claude', icon: claudeIcon, match: /\bclaude\b|\banthropic\b/ },
  { id: 'codex', label: 'Codex', icon: codexIcon, match: /\bcodex\b/ },
  { id: 'openai', label: 'OpenAI', icon: openaiIcon, match: /\bopenai\b|\bchatgpt\b|\bgpt\b/ },
  { id: 'opencode', label: 'OpenCode', icon: opencodeIcon, match: /\bopencode\b/ },
  { id: 'copilot', label: 'GitHub Copilot', icon: copilotIcon, match: /\bcopilot\b/ },
  { id: 'cursor', label: 'Cursor', icon: cursorIcon, match: /\bcursor\b/ },
  { id: 'windsurf', label: 'Windsurf', icon: windsurfIcon, match: /\bwindsurf\b|\bcodeium\b/ },
  { id: 'cline', label: 'Cline', icon: clineIcon, match: /\bcline\b/ },
  { id: 'devin', label: 'Devin', icon: devinIcon, match: /\bdevin\b/ },
  { id: 'roo-code', label: 'Roo Code', icon: rooCodeIcon, match: /\broo ?code\b|\broo\b/ },
  { id: 'kilo-code', label: 'Kilo Code', icon: kiloCodeIcon, match: /\bkilo ?code\b|\bkilo\b/ },
  { id: 'goose', label: 'Goose', icon: gooseIcon, match: /\bgoose\b/ },
  { id: 'amp', label: 'Amp', icon: ampIcon, match: /\bamp\b/ },
  { id: 'openhands', label: 'OpenHands', icon: openhandsIcon, match: /\bopenhands\b|\bopen hands\b/ },
  { id: 'kiro', label: 'Kiro', icon: kiroIcon, match: /\bkiro\b/ },
  { id: 'qwen', label: 'Qwen', icon: qwenIcon, match: /\bqwen\b/ },
]

const normalize = (name: string) => name.trim().toLowerCase().replace(/[_\s.-]+/g, ' ')

export function agentProviderFor(name: string): AgentProvider | undefined {
  const normalized = normalize(name)
  if (!normalized) return undefined
  const found = PROVIDERS.find((provider) => provider.match.test(normalized))
  if (!found) return undefined
  return { id: found.id, label: found.label, icon: found.icon }
}
