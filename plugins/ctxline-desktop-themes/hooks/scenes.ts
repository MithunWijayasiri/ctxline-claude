import { CONTOUR } from './contour'
import { ACCENTS, DARK_BASE, isColorId, lightBase, mix } from './looks'
import type { ColorId, Mode } from './looks'

// The still backgrounds, each drawn in the picked accent. No script, no motion, nothing loaded.

export const BACKGROUND_IDS = ['dots', 'contour', 'ember'] as const
export type BackgroundId = (typeof BACKGROUND_IDS)[number]

export const DEFAULT_BACKGROUND: BackgroundId = 'dots'

// `anchor`: the part of the drawing that stays in view when the window crops it.
type Background = { name: string; blurb: string; anchor: 'xMidYMid' | 'xMidYMax'; art: string }

const FULL = 'width="1600" height="1000"'

const mark = (width: number, opacity: number, d: string): string =>
  `<path class="mark" stroke-width="${width}" stroke-opacity="${opacity}" d="${d}"/>`

const CORNER_GLOW =
  '<radialGradient id="corner" cx=".8" cy="0" r="1"><stop class="glow" stop-opacity=".13"/><stop class="glow" offset=".75" stop-opacity="0"/></radialGradient>' +
  `<rect ${FULL} fill="url(#corner)"/>`

const DOT_STEP = 24
const DOT_BLOCK = 4
const BRIGHT_DOT = 5 // second row, second column

function dots(): string {
  // Round caps turn a line of no length into a dot.
  const paths = Array.from(
    { length: DOT_BLOCK ** 2 },
    (_, i) => `M${((i % DOT_BLOCK) + 0.5) * DOT_STEP} ${(Math.floor(i / DOT_BLOCK) + 0.5) * DOT_STEP}h.01`,
  )
  const size = DOT_STEP * DOT_BLOCK

  return (
    `${CORNER_GLOW}<pattern id="dots" width="${size}" height="${size}" patternUnits="userSpaceOnUse">` +
    mark(2.4, 0.5, paths.filter((_, i) => i !== BRIGHT_DOT).join('')) +
    mark(4, 0.95, paths[BRIGHT_DOT]!) +
    `</pattern><rect ${FULL} fill="url(#dots)"/>`
  )
}

// Center x, half width, height above the bottom edge, strength. Uneven on purpose, so it doesn't read as a row.
const EMBERS = [
  [120, 620, 300, 0.4],
  [760, 420, 150, 0.26],
  [1330, 760, 380, 0.46],
] as const

function ember(): string {
  // Eased steps: a straight fade shows its edge on near-black.
  const fade = [1, 0.74, 0.42, 0.18, 0.05, 0]
    .map((opacity, i) => `<stop class="heat" offset="${i / 5}" stop-opacity="${opacity}"/>`)
    .join('')
  const glow = (cx: number, rx: number, ry: number, opacity: number): string =>
    `<ellipse cx="${cx}" cy="1000" rx="${rx}" ry="${ry}" fill="url(#heat)" opacity="${opacity}"/>`

  return `<radialGradient id="heat">${fade}</radialGradient>${glow(800, 1300, 640, 0.22)}${EMBERS.map(([cx, rx, ry, opacity]) => glow(cx, rx, ry, opacity)).join('')}`
}

export const BACKGROUNDS: Record<BackgroundId, Background> = {
  dots: { name: 'Dots', blurb: 'a fine dot grid', anchor: 'xMidYMid', art: dots() },
  contour: {
    name: 'Contour',
    blurb: 'thin map lines, every fourth one brighter',
    anchor: 'xMidYMid',
    art: CORNER_GLOW + mark(1, 0.32, CONTOUR.lines) + mark(1.4, 0.75, CONTOUR.bright),
  },
  ember: { name: 'Ember', blurb: 'a low glow along the bottom edge', anchor: 'xMidYMax', art: ember() },
}

export function isBackgroundId(value: unknown): value is BackgroundId {
  return (BACKGROUND_IDS as readonly unknown[]).includes(value)
}

// The marks mix the accent into gray, so they stay quieter than the app's own accents.
function css(color: ColorId, mode: Mode): string {
  const accent = ACCENTS[color][mode]
  const quiet = mode === 'dark' ? mix(accent, '#5c5c5c', 0.58) : mix(accent, '#979797', 0.62)

  return `.base{fill:${mode === 'dark' ? DARK_BASE : lightBase(color)}}.mark{stroke:${quiet}}.glow{stop-color:${quiet}}.heat{stop-color:${accent}}`
}

/** The background's SVG in one color. Follows the viewer's light or dark mode unless `mode` fixes it. */
export function scene(color: ColorId, background: BackgroundId, mode?: Mode): string {
  const { anchor, art } = BACKGROUNDS[background]
  const colors = mode
    ? css(color, mode)
    : `${css(color, 'dark')}@media (prefers-color-scheme:light){${css(color, 'light')}}`

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="${anchor} slice">` +
    `<style>.mark{fill:none;stroke-linecap:round}${colors}</style><rect class="base" ${FULL}/>${art}</svg>`
  )
}

export const sceneId = (color: ColorId, background: BackgroundId): string => `${color}-${background}`

/** Undefined for an id sceneId didn't make. */
export function parseSceneId(id: string): { color: ColorId; background: BackgroundId } | undefined {
  const [color, background, ...rest] = id.split('-')

  return isColorId(color) && isBackgroundId(background) && rest.length === 0 ? { color, background } : undefined
}
