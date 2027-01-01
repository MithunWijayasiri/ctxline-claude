import starlight from '@astrojs/starlight'
import { defineConfig } from 'astro/config'

const REPO = 'https://github.com/MithunWijayasiri/ctxline-claude'
const OG_IMAGE = 'https://ctxline.js.org/assets/og.png'

export default defineConfig({
  site: 'https://ctxline.js.org',
  // docs/ holds CNAME and the assets the README and npm page link to. Serving it as is keeps every old /assets/ URL.
  publicDir: '../docs',
  // Client scripts import the plugins' own code (pet frames, subagent rows) from outside sites/.
  vite: { server: { fs: { allow: ['..'] } } },
  // Its hover area sits at the bottom of the window, over the hero's slider, and takes the drag.
  devToolbar: { enabled: false },
  redirects: { '/docs': '/docs/install/' },
  integrations: [
    starlight({
      title: 'ctxline',
      description:
        'Zero-config statusline for Claude Code and Desktop. Track context usage, session limits, cost, and git in one line.',
      logo: { src: '../docs/assets/favicon.svg', alt: '' },
      favicon: '/assets/favicon.svg',
      head: [
        { tag: 'link', attrs: { rel: 'icon', href: '/assets/favicon.ico', sizes: '48x48' } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/assets/apple-touch-icon.png' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#171412', media: '(prefers-color-scheme: dark)' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#ece7de', media: '(prefers-color-scheme: light)' } },
        { tag: 'meta', attrs: { property: 'og:image', content: OG_IMAGE } },
        { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
        { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
        { tag: 'meta', attrs: { property: 'og:image:alt', content: 'ctxline statusline for Claude Code' } },
        { tag: 'meta', attrs: { name: 'twitter:image', content: OG_IMAGE } },
      ],
      social: [
        { icon: 'github', label: 'GitHub', href: REPO },
        { icon: 'npm', label: 'npm', href: 'https://www.npmjs.com/package/ctxline-claude' },
        { icon: 'heart', label: 'Support on Ko-fi', href: 'https://ko-fi.com/mithunwijayasiri' },
      ],
      editLink: { baseUrl: `${REPO}/edit/main/sites/` },
      customCss: [
        '@fontsource-variable/hanken-grotesk',
        '@fontsource-variable/jetbrains-mono',
        './src/styles/theme.css',
      ],
      components: {
        Header: './src/components/overrides/Header.astro',
        Hero: './src/components/overrides/Hero.astro',
        ThemeSelect: './src/components/overrides/ThemeSelect.astro',
      },
      expressiveCode: {
        styleOverrides: { borderRadius: '0.375rem', codeFontFamily: 'var(--sl-font-mono)' },
      },
      sidebar: [
        {
          label: 'Statusline',
          items: ['docs/install', 'docs/segments', 'docs/configuration', 'docs/update', 'docs/how-it-works'],
        },
        { label: 'Plugins', items: ['docs/subagents', 'docs/desktop', 'docs/themes'] },
        { label: 'Help', items: ['docs/faq'] },
      ],
    }),
  ],
})
