import type { EngineInterface, Register } from 'claude-code'

import { COLOR_IDS, DEFAULT_COLOR, GLASS, isColorId, LOOKS } from './looks'
import type { ColorId } from './looks'
import { BACKGROUND_IDS, BACKGROUNDS, DEFAULT_BACKGROUND, isBackgroundId, parseSceneId, scene, sceneId } from './scenes'
import type { BackgroundId } from './scenes'

// ctxline-desktop-themes: accent colors and still backgrounds for the Claude desktop app, light and dark.
// `/ctxtheme-accent <color>` and `/ctxtheme-bg <background>` switch them; both picks are kept in $.store and set again
// at every session start (a theme is display-only: --resume brings none back).

const PLUGIN = 'ctxline-desktop-themes'
const COLOR_COMMAND = 'ctxtheme-accent'
const BACKGROUND_COMMAND = 'ctxtheme-bg'
const COLOR_KEY = 'style' // a ColorId, or 'off'. Named before 0.3, when it held a style: a saved 'off' must still count.
const BACKGROUND_KEY = 'background'
const OFF = 'off'

type Pick = { color: ColorId | typeof OFF; background: BackgroundId }

// plugin validate needs the literal here, not PLUGIN.
const APPLIED = { plugin: 'ctxline-desktop-themes', key: 'applied' } as const

// An unreadable store, or a style from before 0.3, falls back to the default rather than no theme at all.
async function savedPick($: EngineInterface): Promise<Pick> {
  const read = (key: string): Promise<unknown> => $.store.get(key).catch(() => undefined)
  const color = await read(COLOR_KEY)
  const background = await read(BACKGROUND_KEY)

  return {
    color: color === OFF || isColorId(color) ? color : DEFAULT_COLOR,
    background: isBackgroundId(background) ? background : DEFAULT_BACKGROUND,
  }
}

async function currentPick($: EngineInterface): Promise<Pick> {
  const { value: applied } = await $.state.get(APPLIED)

  return applied ?? (await savedPick($))
}

const UNSAVED = 'It couldn’t be saved, so new sessions won’t keep it.'

// Saved after the theme changes, so a failed save leaves this session's change standing.
// Resolves the sentence that says whether new sessions keep it.
async function save($: EngineInterface, key: string, value: string, kept: string): Promise<string> {
  return $.store.set(key, value).then(
    () => kept,
    () => UNSAVED,
  )
}

function reasonOf(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

// Resolves why nothing draws the theme right now, or undefined when it's drawn.
// Not drawn isn't a failure: the theme still stands for the session.
// A window that can't take themes (the terminal) throws instead of answering not drawn.
async function apply($: EngineInterface, color: ColorId, background: BackgroundId): Promise<string | undefined> {
  const id = sceneId(color, background)
  const set = await $.theme
    .set({ colors: LOOKS[color].colors, backdrop: { scene: id, glass: GLASS } })
    .catch((err: unknown) => ({ isDrawn: false as const, reason: reasonOf(err) }))

  if (set.isDrawn) {
    return undefined
  }
  $.ui.log(`${id}: not drawn: ${set.reason}`, { to: 'debug' })

  return set.reason
}

function switched(name: string, notDrawn: string | undefined, keep: string): string {
  return notDrawn === undefined
    ? `Switched to ${name}. ${keep}`
    : `Switched to ${name}, but nothing shows it here yet: ${notDrawn}. It appears in the Claude desktop app. ${keep}`
}

// Markdown: the app draws a command's reply as markdown, after the plugin's name.
function row(id: string, current: string, byDefault: string, blurb = ''): string {
  const tags = [id === current && 'current', id === byDefault && 'default'].filter(Boolean)

  return `- \`${id}\`${tags.length > 0 ? ` (${tags.join(', ')})` : ''}${blurb && `: ${blurb}`}`
}

function colorList({ color, background }: Pick): string {
  const now =
    color === OFF ? '**off** (the app’s own look)' : `**${LOOKS[color].name}** on ${BACKGROUNDS[background].name}`

  return [
    `Current theme: ${now}`,
    '',
    ...COLOR_IDS.map(id => row(id, color, DEFAULT_COLOR)),
    '',
    `Switch with \`/${COLOR_COMMAND} <color>\`. Change the background with \`/${BACKGROUND_COMMAND}\`. Turn off with \`/${COLOR_COMMAND} off\`.`,
  ].join('\n')
}

const THEMES_ARE_OFF = `Themes are off, so it shows once you pick a color with \`/${COLOR_COMMAND} <color>\`.`

function backgroundList({ color, background }: Pick): string {
  return [
    `Current background: **${BACKGROUNDS[background].name}**${color === OFF ? `. ${THEMES_ARE_OFF}` : ''}`,
    '',
    ...BACKGROUND_IDS.map(id => row(id, background, DEFAULT_BACKGROUND, BACKGROUNDS[id].blurb)),
    '',
    `Switch with \`/${BACKGROUND_COMMAND} <background>\`.`,
  ].join('\n')
}

async function runColor($: EngineInterface, arg: string): Promise<string> {
  const pick = await currentPick($)

  if (arg === '') {
    return colorList(pick)
  }

  if (arg === OFF) {
    // Nothing to clear in a window that can't take themes.
    await $.theme.clear().catch((err: unknown) => $.ui.log(`off: not cleared: ${reasonOf(err)}`, { to: 'debug' }))
    await $.state.set(APPLIED, { ...pick, color: OFF })

    return `ctxline themes off. Back to the app’s own look. ${await save($, COLOR_KEY, OFF, 'It stays off for new sessions.')}`
  }

  if (!isColorId(arg)) {
    return `No color called “${arg}”. Pick one of: ${COLOR_IDS.join(', ')}, or off.`
  }

  const notDrawn = await apply($, arg, pick.background)
  await $.state.set(APPLIED, { ...pick, color: arg })

  return switched(LOOKS[arg].name, notDrawn, await save($, COLOR_KEY, arg, 'It stays on for new sessions.'))
}

async function runBackground($: EngineInterface, arg: string): Promise<string> {
  const pick = await currentPick($)

  if (arg === '') {
    return backgroundList(pick)
  }

  if (!isBackgroundId(arg)) {
    return `No background called “${arg}”. Pick one of: ${BACKGROUND_IDS.join(', ')}.`
  }

  const { name } = BACKGROUNDS[arg]
  const notDrawn = pick.color === OFF ? undefined : await apply($, pick.color, arg)
  await $.state.set(APPLIED, { ...pick, background: arg })
  const keep = await save($, BACKGROUND_KEY, arg, 'It stays on for new sessions.')

  return pick.color === OFF ? `Background set to ${name}. ${THEMES_ARE_OFF} ${keep}` : switched(name, notDrawn, keep)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    // The terminal can't draw themes: out of its menu there, still run when typed in full.
    const hidden = e.surface === 'terminal' && { isHidden: true as const }
    await $.command.register({
      name: COLOR_COMMAND,
      description: `Switch the ctxline accent color (${[...COLOR_IDS, OFF].join(', ')})`,
      argumentHint: `[${[...COLOR_IDS, OFF].join('|')}]`,
      immediate: true,
      ...hidden,
    })
    await $.command.register({
      name: BACKGROUND_COMMAND,
      description: `Switch the ctxline background (${BACKGROUND_IDS.join(', ')})`,
      argumentHint: `[${BACKGROUND_IDS.join('|')}]`,
      immediate: true,
      ...hidden,
    })

    const pick = await savedPick($)
    if (pick.color !== OFF) {
      await apply($, pick.color, pick.background)
    }
    await $.state.set(APPLIED, pick)

    return next(e)
  }).catch(($, e, next) => next(e))

  on('command.run', { command: COLOR_COMMAND }, async ($, e) => ({
    text: await runColor($, e.args.trim().toLowerCase()),
    isTextDisplayOnly: true,
  })).catch(() => ({ text: 'ctxline themes could not switch the color. Try again.', isTextDisplayOnly: true }))

  on('command.run', { command: BACKGROUND_COMMAND }, async ($, e) => ({
    text: await runBackground($, e.args.trim().toLowerCase()),
    isTextDisplayOnly: true,
  })).catch(() => ({ text: 'ctxline themes could not switch the background. Try again.', isTextDisplayOnly: true }))

  // Draws the backdrop scene this plugin set; another plugin's is left alone.
  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    const pick = parseSceneId(String(e.props.scene))

    if (e.props.plugin !== PLUGIN || pick === undefined || (e.surface !== 'desktop' && e.surface !== 'mobile')) {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)
    const alt = `Background: ${BACKGROUNDS[pick.background].blurb}, in ${pick.color}`

    return <Svg source={scene(pick.color, pick.background)} alt={alt} />
  })
}
