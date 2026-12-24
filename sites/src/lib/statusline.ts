// Build-time only: every statusline on the site is drawn by the statusline.js that ships, so the examples can't drift.
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { ansiToRuns, type Run } from './ansi'

// statusline.js reads this on load; a developer's own opt-outs would drop segments the site needs.
delete process.env.CTXLINE_DISABLE

// Resolved from sites/ (npm scripts run there): a bundled module's own URL points into the build output.
const { renderStatusLine } = createRequire(resolve('package.json'))('../statusline.js')

const GREEN = '\x1b[32m'
const RED = '\x1b[31m'
const DIM = '\x1b[2m'
const RESET = '\x1b[0m'

type Scene = {
  used: number
  hours?: [number, string]
  week?: [number, string]
  cost?: number
  model?: string
  effort?: string
  branch?: string
  sync?: string
  task?: string
  columns?: number
  updated?: { from: string; to: string }
}

// Same format as buildUsageBar in statusline.js, which it doesn't export. Scenes stay under 60% or over 90%.
function usage(label: string, [percent, reset]: [number, string]): string {
  if (percent >= 60 && percent < 90) throw new Error(`${label}${percent}: only green and red usage is drawn here`)
  return `${percent < 60 ? GREEN : RED}${label}${percent}${RESET}${DIM} ↺ ${reset}${RESET}`
}

export function renderScene(scene: Scene): string {
  return renderStatusLine(
    {
      model: { display_name: scene.model ?? 'Opus 5.5' },
      effort: { level: scene.effort ?? 'high' },
      context_window: { remaining_percentage: 100 - scene.used },
      cost: { total_cost_usd: scene.cost },
    },
    {
      dirname: 'my-project',
      branch: scene.branch ?? 'main',
      sync: scene.sync ?? '',
      task: scene.task ?? '',
      cols: scene.columns,
      updated: scene.updated,
    },
    { current: scene.hours && usage('H', scene.hours), weekly: scene.week && usage('W', scene.week) },
  )
}

const HERO: Scene = {
  used: 45,
  hours: [14, '4h20m'],
  week: [31, '2d13h'],
  cost: 44.21,
  sync: `${GREEN}↑2${RESET}${RED}↓1${RESET}`,
  task: 'Fixing tests',
}

export const heroSegments: Run[][] = renderScene(HERO).split(' │ ').map(ansiToRuns)

/** The context segment at 0-100% used: `C45 ███░░░`. */
export const contextFrames: Run[] = Array.from({ length: 101 }, (_, used) => ansiToRuns(renderScene({ used }).split(' │ ')[2])[0])
