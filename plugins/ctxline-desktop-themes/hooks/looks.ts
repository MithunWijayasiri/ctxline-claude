import type { ThemeBackdropGlass, ThemeColors } from 'claude-code'

import { makeColors } from './make-colors.js'

// The accent colors, in the order /ctxtheme-accent lists them. Each is a palette for both modes
// (makeColors turns a few anchors and role seeds into the app's ~100 colors).
// Backgrounds are picked apart from the color (scenes.ts).

export const COLOR_IDS = ['orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink'] as const
export type ColorId = (typeof COLOR_IDS)[number]

export const DEFAULT_COLOR: ColorId = 'orange'

export type Mode = 'dark' | 'light'

export const ACCENTS: Record<ColorId, Record<Mode, string>> = {
  orange: { dark: '#d97757', light: '#c4643f' },
  yellow: { dark: '#e6c04f', light: '#8d6b00' },
  green: { dark: '#7cc47f', light: '#3d8546' },
  teal: { dark: '#4cc3c0', light: '#157a7c' },
  blue: { dark: '#5b9cff', light: '#2a5fc0' },
  purple: { dark: '#a98bf0', light: '#7650b8' },
  pink: { dark: '#ee8abf', light: '#b03f7c' },
}

export const GLASS: ThemeBackdropGlass = { blur: 16, opacity: 0.6 }

/** `share` of `a` (0 to 1) mixed into `b`, both `#rrggbb`. */
export function mix(a: string, b: string, share: number): string {
  const channel = (hex: string, i: number): number => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)

  return `#${[0, 1, 2]
    .map(i =>
      Math.round(channel(a, i) * share + channel(b, i) * (1 - share))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

// Neutral near-black for every color: tinted dark backgrounds tire the eyes. Light mode takes a hint of the accent.
export const DARK_BASE = '#0a0a0a'
export const lightBase = (color: ColorId): string => mix(ACCENTS[color].light, '#ffffff', 0.1)

export type Look = { name: string; colors: ThemeColors; problems: string[] }

function look(id: ColorId): Look {
  const { dark, light } = ACCENTS[id]
  const name = id[0]!.toUpperCase() + id.slice(1)
  const { theme, problems } = makeColors({
    label: `ctxline ${name}`,
    id: `ctxline-${id}`,
    codeTheme: { dark: 'github-dark-dimmed', light: 'github-light' },
    roles: { accent: dark, danger: '#ef6461', success: '#6fc39a', warning: '#e6b553', pro: '#c493d8' },
    dark: {
      gray: {
        anchors: {
          'surface-0': DARK_BASE,
          'surface-1': '#101010',
          'surface-2': '#161616',
          'surface-3': '#1d1d1d',
          'text-primary': '#ededed',
          'text-secondary': '#c0c0c0',
          'text-muted': '#959595',
        },
      },
      git: { added: '#6fc39a', removed: '#ef6461' },
    },
    light: {
      gray: {
        anchors: {
          'surface-0': lightBase(id),
          'surface-1': mix(light, '#ffffff', 0.07),
          'surface-2': mix(light, '#ffffff', 0.03),
          'surface-3': mix(light, '#ffffff', 0.03),
          'text-primary': '#1a1a1a',
          'text-secondary': '#444444',
          'text-muted': '#626262',
        },
      },
      roles: { accent: light, danger: '#c53d3b', success: '#2a8560', warning: '#9a6d0b', pro: '#8a55a8' },
      git: { added: '#2a8560', removed: '#c53d3b' },
    },
  })

  return { name, colors: theme, problems }
}

export const LOOKS = Object.fromEntries(COLOR_IDS.map(id => [id, look(id)])) as Record<ColorId, Look>

export function isColorId(value: unknown): value is ColorId {
  return (COLOR_IDS as readonly unknown[]).includes(value)
}
