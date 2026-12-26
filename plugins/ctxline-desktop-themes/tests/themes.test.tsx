import { expect, test } from 'claude-code/testing'

import { ACCENTS, COLOR_IDS, LOOKS } from '../hooks/looks'
import { BACKGROUND_IDS, scene, sceneId } from '../hooks/scenes'

// Run with: claude plugin test ./plugins/ctxline-desktop-themes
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

const SCENES = COLOR_IDS.flatMap(color => BACKGROUND_IDS.map(background => ({ color, background })))

// The engine stamps origin and presentation on a typed command; a test's call skips them.
const runner = ($: any, command: string) => (args: string) => $.command.run({ command, args } as any)

test('a first session sets Orange on Dots', async ($, on) => {
  const { sets } = engine(on)

  await $.session.start(START)

  expect(sets.length).toBe(1)
  expect(sets[0].backdrop.scene).toBe('orange-dots')
  expect(sets[0].colors.label).toBe('ctxline Orange')
})

test('no accent is used twice', async () => {
  for (const mode of ['dark', 'light'] as const) {
    expect(new Set(COLOR_IDS.map(id => ACCENTS[id][mode])).size).toBe(COLOR_IDS.length)
  }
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
  for (const { color, background } of SCENES) {
    const svg = scene(color, background)

    expect(svg.match(UNSAFE)?.[0]).toBeUndefined()
    expect(svg).not.toMatch(/animation|@keyframes|<animate|<set\b/)
  }
})

test('an unreadable store still sets the default', async ($, on) => {
  const { sets } = engine(on, { store: false })

  await $.session.start(START)

  expect(sets[0]?.backdrop.scene).toBe('orange-dots')
})

test('picks saved before 0.3: an old style becomes the default, off stays off', async ($, on) => {
  const { sets, store } = engine(on)

  store.set('style', 'dusk')
  await $.session.start(START)
  expect(sets.at(-1).backdrop.scene).toBe('orange-dots')

  store.set('style', 'off')
  await $.session.start(START)
  expect(sets.length).toBe(1)
})

test('both commands are hidden from the menu in the terminal only', async ($, on) => {
  const { commands } = engine(on)

  await $.session.start({ ...START, surface: 'terminal' })
  await $.session.start(START)
  // Null: a session that draws nowhere yet, as under the SDK.
  await $.session.start({ ...START, surface: null })

  for (const name of ['ctxtheme-accent', 'ctxtheme-bg']) {
    expect(commands.filter(c => c.name === name).map(c => c.isHidden)).toEqual([true, undefined, undefined])
  }
})

test('/ctxtheme-accent switches the color, remembers, lists and turns off', async ($, on) => {
  const { sets, clears, store } = engine(on)
  const run = runner($, 'ctxtheme-accent')

  await $.session.start(START)

  const ran = await run(' Blue ')
  expect(ran.text).toContain('Switched to Blue')
  expect(sets.at(-1).backdrop.scene).toBe('blue-dots')
  expect(store.get('style')).toBe('blue')

  await $.session.start(START)
  expect(sets.at(-1).backdrop.scene).toBe('blue-dots')

  const list = await run('')
  expect(list.text).toContain('Current theme: **Blue** on Dots')
  expect(list.text).toContain('- `blue` (current)')

  const bad = await run('neon')
  expect(bad.text).toContain('No color called')

  const off = await run('off')
  expect(off.text).toContain('off')
  expect(clears()).toBe(1)

  const before = sets.length
  await $.session.start(START)
  expect(sets.length).toBe(before)
})

test('/ctxtheme-bg switches the background and keeps the color', async ($, on) => {
  const { sets, store } = engine(on)
  const run = runner($, 'ctxtheme-bg')

  await $.session.start(START)
  await runner($, 'ctxtheme-accent')('teal')

  const ran = await run(' Contour ')
  expect(ran.text).toContain('Switched to Contour')
  expect(sets.at(-1).backdrop.scene).toBe('teal-contour')
  expect(store.get('background')).toBe('contour')

  await runner($, 'ctxtheme-accent')('pink')
  expect(sets.at(-1).backdrop.scene).toBe('pink-contour')

  await $.session.start(START)
  expect(sets.at(-1).backdrop.scene).toBe('pink-contour')

  const list = await run('')
  expect(list.text).toContain('Current background: **Contour**')
  expect(list.text).toContain('- `contour` (current): ')

  expect((await run('stars')).text).toContain('No background called')
})

test('/ctxtheme-bg while themes are off is kept for the next color', async ($, on) => {
  const { sets } = engine(on)

  await $.session.start(START)
  await runner($, 'ctxtheme-accent')('off')
  const before = sets.length

  const ran = await runner($, 'ctxtheme-bg')('ember')
  expect(ran.text).toContain('Themes are off')
  expect(sets.length).toBe(before)

  await runner($, 'ctxtheme-accent')('green')
  expect(sets.at(-1).backdrop.scene).toBe('green-ember')
})

test('the lists show what is on screen when it could not be saved', async ($, on) => {
  const { clears } = engine(on, { store: false })
  const run = runner($, 'ctxtheme-accent')

  await $.session.start(START)

  expect((await run('purple')).text).toContain('It couldn’t be saved')
  expect((await runner($, 'ctxtheme-bg')('contour')).text).toContain('It couldn’t be saved')
  expect((await run('')).text).toContain('Current theme: **Purple** on Contour')

  expect((await run('off')).text).toContain('It couldn’t be saved')
  expect(clears()).toBe(1)
  expect((await run('')).text).toContain('Current theme: **off**')
})

test('both commands say why when nothing draws the theme yet', async ($, on) => {
  // No client that draws themes is attached, as in a terminal-only session.
  const { store } = engine(on, { notDrawn: 'no desktop client attached' })

  await $.session.start(START)

  const color = await runner($, 'ctxtheme-accent')('yellow')
  expect(color.text).toContain('Switched to Yellow, but nothing shows it here yet: no desktop client attached')
  expect(store.get('style')).toBe('yellow')

  const background = await runner($, 'ctxtheme-bg')('contour')
  expect(background.text).toContain('Switched to Contour, but nothing shows it here yet: no desktop client attached')
  expect(store.get('background')).toBe('contour')
})

test('/ctxtheme-accent keeps the pick where the theme call throws', async ($, on) => {
  const { store } = engine(on, { throws: 'no themes in this window' })
  const run = runner($, 'ctxtheme-accent')

  await $.session.start(START)

  const ran = await run('blue')
  expect(ran.text).toContain('Switched to Blue, but nothing shows it here yet')
  expect(store.get('style')).toBe('blue')
  expect((await run('')).text).toContain('Current theme: **Blue**')

  const off = await run('off')
  expect(off.text).toContain('ctxline themes off')
  expect(store.get('style')).toBe('off')
})

test('the backdrop draws each scene and leaves others alone', async ($, on) => {
  on('ui.render', ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })
  const mount = (props: { scene: string; plugin: string }) =>
    $.ui.mount({
      plugin: PLUGIN,
      surface: 'desktop',
      component: 'Backdrop',
      requestId: 'r1',
      props: { ...props, glass: false },
    } as any)

  for (const { color, background } of SCENES) {
    const ui = await mount({ scene: sceneId(color, background), plugin: PLUGIN })
    const svg: any = await ui.find({ type: 'Svg' } as any)

    expect(svg?.props.source).toBe(scene(color, background))
    expect(svg?.props.source.length).toBeLessThan(131072)
    expect(svg?.props.alt).toContain(color)
    await ui.unmount()
  }

  for (const props of [
    { scene: 'orange-dots', plugin: 'someone-else' },
    { scene: 'dusk', plugin: PLUGIN },
  ]) {
    const other = await mount(props)

    expect((await other.find({ type: 'Text', text: /engine/ } as any))?.text).toBe('engine')
    await other.unmount()
  }
})
