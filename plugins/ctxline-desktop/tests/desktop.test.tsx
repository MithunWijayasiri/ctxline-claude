import { expect, mock, test } from 'claude-code/testing'

// Run with: claude plugin test ./plugins/ctxline-desktop
// Colors and thresholds are hand-copied from statusline.js: change one side, change both.

const START = { cwd: '/', surface: 'desktop', isInteractive: true } as const

type Setup = {
  cwd?: string
  branch?: string
  counts?: string // `git rev-list --left-right --count`: behind, then ahead
  context?: object
  hour?: number
  week?: number
  auth?: 'bearer' | 'api-key'
  status?: number
  limits?: unknown
}

const scoped = (display_name: unknown, percent: unknown, kind = 'weekly_scoped') => ({
  kind,
  percent,
  scope: { model: { display_name } },
})

// Starts a session with the engine's answers given, and draws the rows above the prompt.
async function band($: any, on: any, setup: Setup = {}): Promise<any> {
  const { cwd = '/work/app', branch = 'main', counts = '0\t0', auth = 'bearer', status = 200, limits = [] } = setup
  const context = { window: 200000, tokens: 40000, percent: 20, ...setup.context }
  const rateLimits = [
    { kind: 'five_hour', percentUsed: setup.hour ?? 10 },
    { kind: 'seven_day', percentUsed: setup.week ?? 10 },
  ]
  mock.clock(on)
  on('session.start', (_: unknown, e: any) => ({ cwd: e.cwd }))
  on('session.cwd', () => ({ value: cwd }))
  on('session.usage', () => ({ value: { startedAt: 0, context, rateLimits } }))
  on('session.authorize', () => ({ value: { handle: 'h', kind: auth } }))
  on('http.fetch', () => ({
    value: { status, ok: status === 200, headers: {}, text: JSON.stringify({ limits }) },
  }))
  on('process.run', (_: unknown, e: any) => ({
    value: { exitCode: 0, stdout: e.argv.includes('branch') ? branch : counts, stderr: '' },
  }))
  await $.session.start(START)
  return $.ui.mount({
    plugin: 'ctxline-desktop',
    surface: 'desktop',
    component: 'AbovePrompt',
    requestId: 'band',
    props: { hasSurvey: false, isWorking: false },
  })
}

const colorOf = async (ui: any, text: string) =>
  (await ui.findAll({ type: 'Text' })).find((t: any) => t.text === text)?.props.color
const shown = async (ui: any) => (await ui.find({ type: 'Box' })).text

for (const [percent, color] of [
  [59, 'green'],
  [60, 'yellow'],
  [79, 'yellow'],
  [80, '#ff8700'],
  [89, '#ff8700'],
  [90, 'red'],
] as const) {
  test(`usage at ${percent}% is ${color}`, async ($, on) => {
    const ui = await band($, on, { hour: percent })
    expect(await colorOf(ui, `${percent}%`)).toBe(color)
  })
}

for (const [percent, color] of [
  [49, '#22c55e'],
  [50, '#eab308'],
  [64, '#eab308'],
  [65, '#ff8700'],
  [79, '#ff8700'],
  [80, '#f43f5e'],
] as const) {
  test(`context line at ${percent}% is ${color}`, async ($, on) => {
    const ui = await band($, on, { context: { percent } })
    const line = (await ui.findAll({ type: 'Svg' })).at(-1)
    expect(line.props.alt).toBe(`context ${percent}% used`)
    expect(line.props.source).toContain(`width="${percent * 10}" height="3" rx="1.5" fill="${color}"`)
  })
}

test('context fills against the compact window when that is smaller', async ($, on) => {
  const ui = await band($, on, { context: { breakdown: { rawMaxTokens: 100000 } } })
  expect(await shown(ui)).toContain('40k / 100k')
  expect((await ui.findAll({ type: 'Svg' })).at(-1).props.alt).toBe('context 40% used')
})

test('model limits: orange until 90, then red', async ($, on) => {
  const ui = await band($, on, { limits: [scoped('Fable', 89), scoped('Opus', 90)] })
  expect(await shown(ui)).toContain('F 89% · O 90%')
  expect(await colorOf(ui, '89%')).toBe('#ff8700')
  expect(await colorOf(ui, '90%')).toBe('red')
})

test('model limits: values are clamped, unusable entries dropped', async ($, on) => {
  const limits = [scoped('fable', 140), scoped('Opus', 5, 'daily'), scoped(' ', 5), scoped('Sonnet', 'x'), null]
  const ui = await band($, on, { limits })
  expect(await shown(ui)).toContain('W 10% · F 100%')
  expect(await shown(ui)).not.toMatch(/[OS] \d/)
})

test('an API key shows no model limits', async ($, on) => {
  const ui = await band($, on, { auth: 'api-key', limits: [scoped('Fable', 50)] })
  expect(await shown(ui)).not.toContain('F 50%')
})

test('folder, branch and sync counts; long names are cut', async ($, on) => {
  const ui = await band($, on, { cwd: `C:\\work\\${'f'.repeat(30)}`, branch: 'b'.repeat(40), counts: '3\t2' })
  expect(await shown(ui)).toContain(`${'f'.repeat(23)}… ⎇ ${'b'.repeat(31)}… ↑2↓3`)
})
