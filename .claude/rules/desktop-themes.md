---
paths:
  - "plugins/ctxline-desktop-themes/**"
---

# Desktop themes plugin (`ctxline-desktop-themes`)

Theme mod for the desktop app. Shares no code or state with `ctxline-desktop`.

- `hooks/looks.ts` — color ids, default, `ACCENTS` (dark + light hex per color), shared palette via `makeColors`, `codeTheme` (Shiki names; untested, Desktop ignores names it doesn't offer).
- `hooks/scenes.ts` — background ids, default, `scene(color, background)` SVG. Scene id = `<color>-<background>`.
- `hooks/contour.ts` — traces Contour's map lines at load (~0.1 s, once); no generated data file.
- `hooks/register.tsx` — `/ctxtheme-accent`, `/ctxtheme-bg`, store, apply.
- `types/index.d.ts` — repeats both id lists (validate refuses imports).
- `hooks/make-colors.js` + `.d.ts` — verbatim copy from the plugin-authoring skill; never edit, re-copy when the build updates.

## Colors

- Named by plain color. No accent twice (test-enforced), no near-repeats, no red (reads as an error).
- New color = `COLOR_IDS` + one `ACCENTS` line + `types/index.d.ts`; everything else is shared or mixed from it.
- Dark surfaces: neutral near-black for all. No tinted dark backgrounds (eye strain). Light surfaces: a hint of the accent.
- `makeColors` `problems`: a line starting `Desktop won't paint` makes Desktop drop the whole theme; other lines still paint.
- Not themable via the API (README notes it): permission prompts, terminal pane, Changes/files panel, code block background.

## Backgrounds

- Quiet and abstract: Dots (one bright mark per 4 × 4 block; model = the site's `PlainArt.astro`), Contour (every 4th line bright), both with a faint glow top right; Ember (glow along the bottom edge, `xMidYMax` so a crop keeps it). No scenery, labels or mascots. Old scenic themes → git history: `.archive/desktop-themes/` at `0677803`.
- Every background works with every color; marks use the accent mixed into gray, Ember's glow the accent itself.
- New background → also its `display: none` rule in `ThemesDemo.astro`. Keep it small: the site inlines each one 14 times per page.
- Plain `<Svg>` from the `ui.render` `Backdrop` hook, no `isInteractive` (its sandboxed frame blanks on each source change → flash). Desktop/mobile only; another plugin's backdrop → `next`.
- No script or motion (CPU, laptop heat); no `animation`/`@keyframes`, each under 131,072 chars — both test-enforced. CSS only in the scene's own `<style>`.
- Dark first, light in `@media (prefers-color-scheme: light)`. Backdrop follows the app's light/dark switch; app vs OS mode mismatch untested.

## `/ctxtheme-accent [<color>|off]`, `/ctxtheme-bg [<background>]`

- Not `/theme` (built-in, refused).
- `session.start` `surface` = `terminal` → both registered `isHidden`: not in the CLI menu, run when typed in full. Any other surface, `null` included → listed.
- Picks in `$.store` keys `style` (color or `off`; key name predates 0.3, kept so a saved `off` still counts) and `background`, re-applied every `session.start` (theme is display-only; `--resume` brings none back). Unreadable store or unknown value, old style names included → default.
- Throwing `$.theme.set`/`clear` (window can't take themes, e.g. terminal) → not drawn; pick still saved.
- Lists read what's shown from `$.state` `applied`, so a failed save still lists what's on screen.
- `/ctxtheme-bg` while off → saved, not drawn; shows with the next color.
- `off` → `$.theme.clear()` clears any plugin's theme → only on the person's ask.

## Known limits (found by testing, README says so)

- Desktop `/clear` removes the background for that session: it claims a pre-started spare session, no `session.start`. Neither works: `command.run` hook on `clear` (never runs), re-setting theme on `session.attach`. New Code session or `/resume` brings it back.
- Theme outlives the plugin: removed without `/ctxtheme-accent off` → app keeps its colors, even after restart.

## Mirrors — update when a color or background changes

- Site demo runs `looks.ts` + `scenes.ts` at build time. Not drift-tested: `sites/src/content/docs/docs/themes.mdx`, counts in `sites/src/pages/index.astro`, `docs/assets/desktop-themes-preview.jpg` (hand-made), README "Themes".

## Ship + validate

- Bump `version` in `plugins/ctxline-desktop-themes/.claude-plugin/plugin.json` with every change meant to ship.
- `claude plugin validate ./plugins/ctxline-desktop-themes`, `claude plugin test ./plugins/ctxline-desktop-themes`; both in CI.
