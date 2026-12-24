import { ACCENTS, DARK_BASE, isColorId, lightBase, mix } from './looks'
import type { ColorId, Mode } from './looks'

// The still backgrounds: one small mark repeated in blocks of 4 x 4, one mark per block brighter,
// and a faint glow in the top right corner. No script, no motion, nothing loaded.

export const BACKGROUND_IDS = ['dots', 'ticks', 'prompt'] as const
export type BackgroundId = (typeof BACKGROUND_IDS)[number]

export const DEFAULT_BACKGROUND: BackgroundId = 'dots'

type Mark = { path: (x: number, y: number, row: number) => string; width: number; opacity: number }

type Background = { name: string; blurb: string; step: number; mark: Mark; bright: Mark }

// Odd rows sit half a step over, like brickwork. The half pixel keeps the 1px strokes sharp.
const tick = (height: number) => (x: number, y: number, row: number): string =>
  `M${x + (row % 2 ? 6.5 : -5.5)} ${y - height / 2}v${height}`

export const BACKGROUNDS: Record<BackgroundId, Background> = {
  dots: {
    name: 'Dots',
    blurb: 'a fine dot grid',
    step: 24,
    // Round caps turn a line of no length into a dot.
    mark: { path: (x, y) => `M${x} ${y}h.01`, width: 2.4, opacity: 0.5 },
    bright: { path: (x, y) => `M${x} ${y}h.01`, width: 4, opacity: 0.95 },
  },
  ticks: {
    name: 'Ticks',
    blurb: 'short upright dashes, offset row by row',
    step: 24,
    mark: { path: tick(8), width: 1, opacity: 0.4 },
    bright: { path: tick(12), width: 1.5, opacity: 0.95 },
  },
  prompt: {
    name: 'Prompt',
    blurb: 'tiny prompt arrows, a few with a cursor',
    step: 32,
    mark: { path: (x, y) => `M${x - 2.5} ${y - 3.5}l4 3.5l-4 3.5`, width: 1, opacity: 0.42 },
    bright: { path: (x, y) => `M${x - 3} ${y - 4.5}l5 4.5l-5 4.5M${x + 6} ${y + 5}h7`, width: 1.4, opacity: 0.95 },
  },
}

export function isBackgroundId(value: unknown): value is BackgroundId {
  return (BACKGROUND_IDS as readonly unknown[]).includes(value)
}

const BLOCK = 4
const BRIGHT = 5 // second row, second column

function texture({ step, mark, bright }: Background): string {
  const paths = Array.from({ length: BLOCK * BLOCK }, (_, i) => {
    const row = Math.floor(i / BLOCK)

    return (i === BRIGHT ? bright : mark).path((i % BLOCK + 0.5) * step, (row + 0.5) * step, row)
  })
  const draw = ({ width, opacity }: Mark, d: string): string =>
    `<path class="mark" stroke-width="${width}" stroke-opacity="${opacity}" d="${d}"/>`

  return draw(mark, paths.filter((_, i) => i !== BRIGHT).join('')) + draw(bright, paths[BRIGHT]!)
}

// The accent is mixed into gray, so the marks stay quieter than the app's own accents.
function css(color: ColorId, mode: Mode): string {
  const { dark, light } = ACCENTS[color]
  const mark = mode === 'dark' ? mix(dark, '#5c5c5c', 0.58) : mix(light, '#979797', 0.62)

  return `.base{fill:${mode === 'dark' ? DARK_BASE : lightBase(color)}}.mark{stroke:${mark}}.glow{stop-color:${mark}}`
}

/** The background's SVG in one color. Follows the viewer's light or dark mode unless `mode` fixes it. */
export function scene(color: ColorId, background: BackgroundId, mode?: Mode): string {
  const size = BACKGROUNDS[background].step * BLOCK
  const colors = mode
    ? css(color, mode)
    : `${css(color, 'dark')}@media (prefers-color-scheme:light){${css(color, 'light')}}`

  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">' +
    `<style>.mark{fill:none;stroke-linecap:round}${colors}</style>` +
    '<defs><radialGradient id="glow" cx=".8" cy="0" r="1"><stop class="glow" stop-opacity=".13"/><stop class="glow" offset=".75" stop-opacity="0"/></radialGradient>' +
    `<pattern id="texture" width="${size}" height="${size}" patternUnits="userSpaceOnUse">${texture(BACKGROUNDS[background])}</pattern></defs>` +
    '<rect class="base" width="1600" height="1000"/><rect width="1600" height="1000" fill="url(#glow)"/><rect width="1600" height="1000" fill="url(#texture)"/></svg>'
  )
}

export const sceneId = (color: ColorId, background: BackgroundId): string => `${color}-${background}`

/** Undefined for an id sceneId didn't make. */
export function parseSceneId(id: string): { color: ColorId; background: BackgroundId } | undefined {
  const [color, background, ...rest] = id.split('-')

  return isColorId(color) && isBackgroundId(background) && rest.length === 0 ? { color, background } : undefined
}
