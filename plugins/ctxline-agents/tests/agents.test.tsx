import { expect, mock, test } from 'claude-code/testing'

// Run with: claude plugin test ./plugins/ctxline-agents
// .tsx, not .ts: `npm test` (node --test) would pick up a *.test.ts and fail on the import above.

const AGENT = {
  id: 'a1',
  description: 'review',
  type: 'general-purpose',
  status: 'running',
  kind: 'local_agent',
  taskStatus: 'running',
  label: 'reviewer',
  startTime: 0,
  cwd: '/',
  model: 'claude-opus-5',
  effort: 'max',
  contextWindowSize: 200000,
  tokenCount: 45200,
  tokenSamples: [],
  hasRow: true,
  rowIds: ['a1'],
  isHidden: false,
}

// The body the plugin passes on for a row, at 252s on the clock.
async function body($: any, on: any, props: object): Promise<string> {
  let seen: string | undefined
  const clock = mock.clock(on)
  await clock.set(clock.now() + 252_000)
  on('ui.render', { component: 'AgentRow' }, (_: unknown, e: any, next: any) => {
    seen = e.props.body
    return next(e)
  })
  const ui = await $.ui.mount({
    plugin: 'ctxline-agents',
    surface: 'terminal',
    component: 'AgentRow',
    requestId: 'a1',
    props: { ...AGENT, startTime: clock.now() - 252_000, ...props },
  })
  await ui.unmount()
  if (seen === undefined) throw new Error('no body reached the engine')
  return seen
}

const plain = (s: string): string => s.replace(/\x1b\[[0-9;]*m/g, '')

test('full row: label, model and effort, context bar, elapsed', async ($, on) => {
  expect(await body($, on, {})).toBe(
    'reviewer │ Opus 5\x1b[31m · max\x1b[0m │ \x1b[32mC23 █░░░░░\x1b[0m │ \x1b[2m⏱ 4m12s\x1b[0m',
  )
})

test('no model, effort or window: label and elapsed only', async ($, on) => {
  const row = await body($, on, { model: undefined, effort: undefined, contextWindowSize: undefined })
  expect(plain(row)).toBe('reviewer │ ⏱ 4m12s')
})

test('dated model id, numeric effort', async ($, on) => {
  const row = await body($, on, { model: 'claude-haiku-4-5-20251001', effort: 12000 })
  expect(plain(row)).toBe('reviewer │ Haiku 4.5 · 12000 │ C23 █░░░░░ │ ⏱ 4m12s')
})

test('replaces the body subagentStatusLine already set', async ($, on) => {
  expect(plain(await body($, on, { body: 'old row' }))).toContain('reviewer │ Opus 5')
})

test('long multi-line label is cut so the numbers fit', async ($, on) => {
  const row = plain(await body($, on, { label: 'Reading the settings\nmodule and its tests', columns: 60 }))
  expect(row).toBe('Reading the settings … │ Opus 5 · max │ C23 █░░░░░ │ ⏱ 4m12s')
})

test('wide characters are cut by terminal cells, not string length', async ($, on) => {
  const row = plain(await body($, on, { label: '設定ファイルとテストを確認しています', columns: 60 }))
  expect(row).toBe('設定ファイルとテスト… │ Opus 5 · max │ C23 █░░░░░ │ ⏱ 4m12s')
})
