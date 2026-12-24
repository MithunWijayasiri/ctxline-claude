import { expect, test } from 'claude-code/testing'

import { LOOKS, STYLE_IDS } from '../hooks/looks'
import { SCENE_ALT, SCENES } from '../hooks/scenes'

// Run with: claude plugin test ./desktop-themes
// Nothing sits beneath the plugin in a test: each hook here stands for the
// engine (the theme, the store and the command menu).

const PLUGIN = 'ctxline-desktop-themes'
const START = { cwd: '/', surface: 'desktop', isInteractive: true } as const

type Engine = { commands: any[]; sets: any[]; clears: () => number; store: Map<string, unknown> }

function engine(on: any, opts: { store?: boolean; notDrawn?: string; throws?: string } = {}): Engine {
  const commands: any[] = []
  const sets: any[] = []
  const store = new Map<string, unknown>()
  const state = new Map<string, unknown>()
  let clears = 0

  on('command.register', (_: unknown, e: any) => {
    commands.push(e)

    return { value: { command: e.name } }
  })
  on('state.get', (_: unknown, e: any) => ({ value: { value: state.get(e.key), version: 0 } }))
  on('state.set', (_: unknown, e: any) => {
    state.set(e.key, e.value)

    return { value: { isSet: true, version: 1 } }
  })
  on('session.start', (_: unknown, e: any) => ({ cwd: e.cwd }))
  on('theme.set', (_: unknown, e: any) => {
    sets.push(e)
    if (opts.throws !== undefined) {
      throw new Error(opts.throws)
    }

    return opts.notDrawn === undefined
      ? { value: { isDrawn: true, requestId: 'r1' } }
      : { value: { isDrawn: false, reason: opts.notDrawn } }
  })
  on('theme.clear', () => {
    clears++
    if (opts.throws !== undefined) {
      throw new Error(opts.throws)
    }

    return { value: { isDrawn: false, reason: 'cleared' } }
  })
  if (opts.store !== false) {
    on('store.get', (_: unknown, e: any) => ({ value: store.get(e.key) }))
    on('store.set', (_: unknown, e: any) => {
      store.set(e.key, e.value)

      return { value: undefined }
    })
  }

  return { commands, sets, clears: () => clears, store }
}

test('a first session sets Dusk, palette and its scene', async ($, on) => {
  const { sets } = engine(on)

  await $.session.start(START)

  expect(sets.length).toBe(1)
  expect(sets[0].backdrop.scene).toBe('dusk')
  expect(sets[0].colors.label).toBe('ctxline Dusk')
})

test('every palette is one Desktop paints', async () => {
  for (const look of Object.values(LOOKS)) {
    expect(look.problems.filter(p => p.startsWith("Desktop won't paint"))).toEqual([])
  }
})

// makeColors checks each text tone on every surface, dark and light (AA, or the app's own pair if lower).
// Under 3:1 it reports only behind a "Desktop won't paint …: " prefix.
test('body text reads on every surface', async () => {
  for (const look of Object.values(LOOKS)) {
    expect(look.problems.filter(p => /(?:^|: )text-(primary|secondary|muted) on surface-/.test(p))).toEqual([])
  }
})

// Anything that could run code or load from outside the scene itself.
const UNSAFE =
  /<script|javascript:|href=|<use\b|<image|<foreignObject|<iframe|<object|<embed|<a\b|@import|data:|\son\w+=|<!ENTITY|<!DOCTYPE|url\((?!#)/i

test('every scene is self-contained and has no motion', async () => {
  for (const id of STYLE_IDS) {
    const svg = SCENES[id]

    expect(svg.match(UNSAFE)?.[0]).toBeUndefined()
    expect(SCENE_ALT[id].length).toBeGreaterThan(20)

    expect(svg).not.toMatch(/animation|@keyframes|<animate|<set\b/)
  }
})

test('an unreadable store still sets Dusk', async ($, on) => {
  const { sets } = engine(on, { store: false })

  await $.session.start(START)

  expect(sets[0]?.backdrop.scene).toBe('dusk')
})

test('/ctxtheme is hidden from the menu in the terminal only', async ($, on) => {
  const { commands } = engine(on)

  await $.session.start({ ...START, surface: 'terminal' })
  await $.session.start(START)
  // Null: a session that draws nowhere yet, as under the SDK.
  await $.session.start({ ...START, surface: null })

  expect(commands.map(c => c.isHidden)).toEqual([true, undefined, undefined])
})

test('/ctxtheme switches, remembers, lists and turns off', async ($, on) => {
  const { sets, clears, store } = engine(on)

  // The engine stamps origin and presentation on a typed command; a test's call skips them.
  const run = (args: string) => $.command.run({ command: 'ctxtheme', args } as any)

  await $.session.start(START)

  const ran = await run(' Ember ')
  expect(ran.text).toContain('Switched to Ember')
  expect(sets.at(-1).backdrop.scene).toBe('ember')
  expect(store.get('style')).toBe('ember')

  await $.session.start(START)
  expect(sets.at(-1).backdrop.scene).toBe('ember')

  const list = await run('')
  expect(list.text).toContain('Current theme: **Ember**')
  expect(list.text).toContain('- `ember` (current): ')

  const bad = await run('neon')
  expect(bad.text).toContain('No style called')

  const off = await run('off')
  expect(off.text).toContain('off')
  expect(clears()).toBe(1)

  const before = sets.length
  await $.session.start(START)
  expect(sets.length).toBe(before)
})

test('/ctxtheme lists the style on screen when it could not be saved', async ($, on) => {
  const { clears } = engine(on, { store: false })
  const run = (args: string) => $.command.run({ command: 'ctxtheme', args } as any)

  await $.session.start(START)

  const ran = await run('ember')
  expect(ran.text).toContain('It couldn’t be saved')

  const list = await run('')
  expect(list.text).toContain('Current theme: **Ember**')

  const off = await run('off')
  expect(off.text).toContain('It couldn’t be saved')
  expect(clears()).toBe(1)
  expect((await run('')).text).toContain('Current theme: **off**')
})

test('/ctxtheme says why when nothing draws the theme yet', async ($, on) => {
  // No client that draws themes is attached, as in a terminal-only session.
  const { store } = engine(on, { notDrawn: 'no desktop client attached' })
  const run = (args: string) => $.command.run({ command: 'ctxtheme', args } as any)

  await $.session.start(START)

  const ran = await run('phoenix')
  expect(ran.text).toContain('Switched to Phoenix, but nothing shows it here yet')
  expect(ran.text).toContain('no desktop client attached')
  expect(store.get('style')).toBe('phoenix')
})

test('/ctxtheme keeps the pick where the theme call throws', async ($, on) => {
  const { store } = engine(on, { throws: 'no themes in this window' })
  const run = (args: string) => $.command.run({ command: 'ctxtheme', args } as any)

  await $.session.start(START)

  const ran = await run('contour')
  expect(ran.text).toContain('Switched to Contour, but nothing shows it here yet')
  expect(store.get('style')).toBe('contour')
  expect((await run('')).text).toContain('Current theme: **Contour**')

  const off = await run('off')
  expect(off.text).toContain('ctxline themes off')
  expect(store.get('style')).toBe('off')
})

test('the backdrop draws each scene and leaves other plugins alone', async ($, on) => {
  on('ui.render', ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })

  for (const scene of STYLE_IDS) {
    const ui = await $.ui.mount({
      plugin: PLUGIN,
      surface: 'desktop',
      component: 'Backdrop',
      requestId: 'r1',
      props: { scene, plugin: PLUGIN, glass: false },
    } as any)
    const svg: any = await ui.find({ type: 'Svg' } as any)

    expect(svg?.props.source.startsWith('<svg')).toBe(true)
    expect(svg?.props.source.length).toBeLessThan(131072)
    expect(svg?.props.alt).toBe(SCENE_ALT[scene])
    await ui.unmount()
  }

  const other = await $.ui.mount({
    plugin: PLUGIN,
    surface: 'desktop',
    component: 'Backdrop',
    requestId: 'r2',
    props: { scene: 'dusk', plugin: 'someone-else', glass: false },
  } as any)

  expect((await other.find({ type: 'Text', text: /engine/ } as any))?.text).toBe('engine')
  await other.unmount()
})
