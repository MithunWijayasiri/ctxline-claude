import type { AgentInfo, Register } from 'claude-code'

// Row format, colors and thresholds are hand-copied from statusline.js (renderSubagentTask).
const RESET = '\x1b[0m'
const DIM = '\x1b[2m'
const GREEN = '\x1b[32m'
const YELLOW = '\x1b[33m'
const ORANGE = '\x1b[38;5;208m'
const RED = '\x1b[31m'
const PURPLE = '\x1b[38;5;135m'

const SEGMENT_SEP = ' │ '
const BAR_WIDTH = 6
const MIN_LABEL_LEN = 8

// Code points that take two terminal cells: CJK, Hangul, fullwidth forms, emoji.
const WIDE = /[\u{1100}-\u{115f}\u{2e80}-\u{a4cf}\u{ac00}-\u{d7a3}\u{f900}-\u{faff}\u{fe30}-\u{fe4f}\u{ff00}-\u{ff60}\u{ffe0}-\u{ffe6}\u{20000}-\u{3fffd}\p{Emoji_Presentation}]/u

function cellWidth(text: string): number {
  return [...text].reduce((width, char) => width + (WIDE.test(char) ? 2 : 1), 0)
}

// Cuts to at most `room` cells, the ellipsis included, never inside a surrogate pair.
function clip(text: string, room: number): string {
  if (cellWidth(text) <= room) return text
  let kept = ''
  for (const char of text) {
    if (cellWidth(kept + char) > room - 1) break
    kept += char
  }
  return kept + '…'
}

function effortColor(effort: string): string {
  if (effort === 'max') return RED
  if (effort === 'ultracode') return PURPLE
  return DIM
}

// "claude-haiku-4-5-20251001" -> "Haiku 4.5"
function shortenModelId(id: string): string {
  const [family = '', ...version] = id
    .replace(/^(us\.)?(anthropic\.)?claude-/, '')
    .replace(/-\d{8}$/, '')
    .split('-')
  return [family.charAt(0).toUpperCase() + family.slice(1), version.join('.')].filter(Boolean).join(' ')
}

function contextBar(tokens: number, window: number): string {
  const used = Math.max(0, Math.min(100, Math.round((tokens / window) * 100)))
  const filled = Math.round((used / 100) * BAR_WIDTH)
  const color = used < 50 ? GREEN : used < 65 ? YELLOW : used < 80 ? ORANGE : RED
  return `${color}C${used} ${'█'.repeat(filled)}${'░'.repeat(BAR_WIDTH - filled)}${RESET}`
}

function elapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(total / 3600)
  const mins = Math.floor((total % 3600) / 60)
  if (hours > 0) return `${hours}h${mins}m`
  if (mins > 0) return `${mins}m${total % 60}s`
  return `${total}s`
}

function agentRow(agent: AgentInfo, now: number, columns?: number): string {
  const parts: string[] = []
  const effort = agent.effort === undefined ? '' : String(agent.effort)
  if (agent.model) {
    const model = shortenModelId(agent.model)
    parts.push(effort ? `${model}${effortColor(effort)} · ${effort}${RESET}` : model)
  } else if (effort) {
    parts.push(`${effortColor(effort)}${effort}${RESET}`)
  }
  if (agent.contextWindowSize) parts.push(contextBar(agent.tokenCount, agent.contextWindowSize))
  parts.push(`${DIM}⏱ ${elapsed(now - agent.startTime)}${RESET}`)
  const rest = SEGMENT_SEP + parts.join(SEGMENT_SEP)

  // A label can be a multi-line progress summary: a line break makes the row taller, and the
  // row is cut at its right edge, so a long label would push the numbers off.
  let label = agent.label.replace(/\s+/g, ' ').trim() || agent.name || 'agent'
  if (columns !== undefined) {
    const room = Math.max(MIN_LABEL_LEN, columns - cellWidth(rest.replace(/\x1b\[[0-9;]*m/g, '')))
    label = clip(label, room)
  }
  return label + rest
}

export const register: Register = on => {
  on('ui.render', { component: 'AgentRow' }, async ($, e, next) => {
    // Replaces the text a still-configured subagentStatusLine already put in body.
    const body = agentRow(e.props, await $.clock.now(), e.props.columns)
    return next({ ...e, props: { ...e.props, body } })
  })
}
