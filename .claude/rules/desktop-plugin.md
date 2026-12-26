---
paths:
  - "plugins/ctxline-desktop/**"
  - "docs/assets/desktop-preview.svg"
---

# Desktop plugin (`ctxline-desktop`)

Status rows for the desktop app's Code tab, which runs no statusline scripts.

- `hooks/hooks.json` → `hooks/register.tsx` → `hooks/pet.ts` (pixel pet SVG frames).
- `types/index.d.ts`: `PluginState` key must match the plugin name or validation fails.
- `plugin.json`: `name` stays kebab-case, `displayName` is the UI name; `icon` not set (Desktop ignores it).

## Layout

```text
<folder> ⎇ <branch> ↑N↓M                                    H <used>% · W <used>% · F <used>%
<pet> <activity>                                           cache <pct>% · <tokens> / <window>
━━━━━━━━━━━━━━━━━━━━──────────────────────────────────────────────────────────────────────────
```

- All inside `AbovePrompt` (plugin can't draw a separate card). No model/effort: Desktop shows them.
- Each row: long item left (shrinks), short item right (`flexShrink={0}`) → long text never pushes numbers off.
- Desktop wraps instead of truncating → cut long strings in code (`clip`, `MAX_*_LEN`).
- Context line: `Svg` 3 CSS px high (`Box` heights are cells), `preserveAspectRatio="none"`; see-through track suits light + dark. `Svg` takes CSS colors, not theme names → `SVG_COLORS`.

## Data sources

- `$.session.usage({ breakdown: 'summary' })` — context (local estimate, no API call) + 5h/7d limits; every 30s + after each turn. Window = `breakdown.rawMaxTokens` (the `autoCompactWindow` cap `/context` uses), capped at `context.window`; fill % recomputed from tokens when they differ.
- Scoped weekly limits — only in `/api/oauth/usage`, via `$.http.fetch` + `$.session.authorize()` (none on an API key); session start + every 30s. Fetch failed → letters kept, grey `00%`.
- Git via `$.process.run`; folder = basename of `$.session.cwd()`. Desktop pre-warms sessions in `~/.claude/spares/spare-<id>`; claiming one moves cwd with no new `session.start` → `prompt.submit` refreshes too.
- Cache hit = Σ`cache_read` / Σ(input + cache_read + cache_creation) over main-loop `turn.complete`; subagent turns (`e.agentId`) ignored; resets on `session.start` (incl. hot reload).

## Desktop constraints (found by testing)

- `PromptHint` not drawn. `SessionMode` drawn on its own row below the model picker since 2.1.296 → not hooked.
- `Svg isInteractive` (needed for SMIL) uses a sandboxed frame that blanks on each source change → flash. Pet stays a plain image, animated by swapping frames (`frame` atom, 250ms tick).

## Mirrors (hand-made)

- `usageColor`/`contextColor`/`modelColor`/scoped-limit parsing copied from `statusline.js` → change both. `tests/desktop.test.tsx` pins the plugin's side only.
- Layout: `docs/assets/desktop-preview.svg`, `sites/src/components/landing/DesktopDemo.astro` (pet frames are real, the rest hand-made), `sites/src/content/docs/docs/desktop.mdx`, README "Claude desktop app".

## Ship + validate

- Bump `version` in `plugins/ctxline-desktop/.claude-plugin/plugin.json` with every change meant to ship. Updates reach users only through the marketplace; auto-update is off by default for third-party ones (`extraKnownMarketplaces.ctxline.autoUpdate: true` in `~/.claude/settings.json`).
- `claude plugin validate ./plugins/ctxline-desktop` + `claude plugin test ./plugins/ctxline-desktop`. Editor "Cannot find module 'claude-code'" → no tsconfig in `plugins/ctxline-desktop/`; editor-only.
