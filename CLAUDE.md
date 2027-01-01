# CLAUDE.md

## What this is

npm package `ctxline-claude` — single-file statusline for Claude Code:

```text
dir ⎇ branch ↑N↓M │ model · effort │ C<used> <bar> │ H<pct> ↺ <reset> │ W<pct> ↺ <reset> │ <model-initial><pct> ↺ <reset> │ $<cost>
⬆ <latest> available · npx ctxline-claude@latest     (or, 5s after a self-install: ⬆ ctxline updated <old> → <new>;
                                                      or, while settings.json has our subagentStatusLine: ⬆ run npx ctxline-claude@latest to remove the deprecated subagentStatusLine)
```

`C` context (only segment with a bar), `H` 5-hour usage, `W` 7-day usage, `<model-initial>` model-scoped weekly limit, `$` session cost. Everything after `dir`/`model`/`C` is conditional — renders only when its source resolves. The `⬆` row is not a segment — appended below the layout, one at a time, first match wins: self-install just landed (updated, `UPDATED_NOTICE_MS` 5s from first render), newer release cached (nudge), our `subagentStatusLine` still in `settings.json` (legacy subagent).

Auto-update (default on; `CTXLINE_DISABLE=autoupdate` off): the detached `update-check` child, on finding a newer npm release, downloads `statusline.js` from GitHub raw at tag `v<latest>`, requires its `VERSION` to equal `<latest>`, and swaps it in via temp file + rename. Only when the running file is `~/.claude/hooks/statusline.js` — a working-tree copy (local testing) is never overwritten. Every release needs its `v<version>` tag pushed, or installs fail and fall back to the nudge.

Repo also ships three Claude Code plugins (mods) → [Plugins](#plugins), and the website → [Site](#site).

## Commands

No build. Edit `statusline.js` directly. Lint/format need `npm install` once; CI runs both on every PR.

```bash
npm test            # render tests (Node built-in runner, zero deps)
npm run test:coverage # npm test + coverage of statusline.js and bin/install.js -> lcov.info (Node 22.5+)
npm run preview     # sample lines for every color band + fallback
npm run preview:svg # regenerate docs/assets/preview.svg's statusline tspans from a real render
npm run lint        # Oxlint, any warning fails
npm run format      # Oxfmt, rewrites files (CI: npm run format:check)
npm pack --dry-run  # preview what publishes

# Main line — the stdin JSON Claude Code sends:
echo '{"model":{"display_name":"Opus 5.5"},"workspace":{"current_dir":"/tmp/x"},"session_id":"t","context_window":{"remaining_percentage":40}}' | node statusline.js

# Update check (detached child; writes ~/.claude/cache/update-cache.json, prints nothing):
node statusline.js update-check
```

Live-test the working tree without installing: `.claude/skills/local-statusline-test/SKILL.md`.

Format traps:
- `const VERSION = '…';` must keep single quotes + semicolon: `isReleaseBody` in installed copies matches that exact line, else auto-update stops.
- `plugins/ctxline-desktop-themes/hooks/make-colors.*` stays unformatted: copied unmodified from Claude Code's kit (`plugins/ctxline-desktop-themes/NOTICE`).

## Architecture

`statusline.js` is the entire product — standalone, zero-dependency Node (built-ins only). Installers copy it alone to `~/.claude/hooks/`: no non-builtin `require()`s, no module split, no sibling files at runtime.

**Execution contract.** Claude Code pipes session JSON via stdin every render, reads stdout (one or two lines). Always print, never hang/throw — every path falls back to cached/partial/`outputFallback()`; failures swallow silently. Timing is load-bearing: stdin raced against `overallTimeout` (500ms with `ANTHROPIC_API_KEY`, else 1300/1600ms by cache presence); first to fire prints and `exit(0)`.

**stdin:** `model.display_name`, `workspace.current_dir`, `effort.level`, `context_window.remaining_percentage`, `cost.total_cost_usd`, `rate_limits.five_hour/seven_day` (`{ used_percentage, resets_at }` — `resets_at` is Unix epoch **seconds**). Env: `COLUMNS` (set by Claude Code v2.1.153+), `CTXLINE_DISABLE` (opt-out: `branch`, `effort`, `cost`, `update`, `autoupdate`, `usage`; `dir`/`model`/`context` always render; disabling skips the work, not just the output).

**Invariants:**
- Usage is cache-first: stdin `rate_limits` or `~/.claude/cache/`, refreshed from the OAuth `/usage` API on the render path only when the cache is past `FRESH_TTL_MS` and no `lastAttempt` cooldown applies (own timeout, 1200ms warm / 1500ms cold). The update check is the one thing that never runs on the render path — detached child, `lastAttempt` stamped before the spawn (failed check or install backs off 1h, successes 3d).
- Model-scoped weekly bars exist only in the OAuth `/usage` payload — never in stdin.
- `collectFacts()` owns fs/child_process/env access; `renderStatusLine()` is pure. Exported under `require.main === module` for direct test use: `renderStatusLine`, `parseScopedLimits`, `parseUsagePayload`, `normalizePercentage`, `readStdinThen`, `serializeUsageCache`, `compareVersions`, `parseRegistryVersion`, `isReleaseBody`, `VERSION` (not `collectFacts` — it's the impure half).
- Caches (`~/.claude/cache/`): `usage-cache.json` fresh 30s, otherwise dim `00` placeholders (no old values; model labels kept from the cache), `lastAttempt` cooldown applies to failed attempts too; `git-cache.json` 5s/60s; `update-cache.json` on the render path: read, plus `lastAttempt` before the spawn and `updatedShownAt` on the updated row's first render. `settings.json` is read (never written) on every render that shows neither the updated row nor the nudge, for the legacy subagent row; `CTXLINE_DISABLE=update` skips it.

Segment sources, color thresholds, layout/wrap rules, full edit-point map: `.claude/skills/restyle-statusline/SKILL.md`.

## Subagent rows

Drawn by `plugins/ctxline-agents/` only. `node statusline.js subagent` stays as a silent no-op: settings from installs up to 1.7.7 still run it, and without the guard it would print the main line. Auto-update never edits settings.

## Plugins

Repo root is plugin marketplace `ctxline` (`.claude-plugin/marketplace.json`). Install: `/plugin marketplace add MithunWijayasiri/ctxline-claude` → `/plugin install <plugin>@ctxline`. All plugins: own `version` (not npm `VERSION`), not in npm `files`, not touched by installers. Marketplace `name` = "from <name>" label + `@` suffix, no spaces. Validate marketplace: `claude plugin validate .`.

- `plugins/ctxline-desktop/` — `ctxline-desktop`, status rows for the Code tab → `.claude/rules/desktop-plugin.md`.
- `plugins/ctxline-desktop-themes/` — `ctxline-desktop-themes`, colors + backdrops → `.claude/rules/desktop-themes.md`.
- `plugins/ctxline-agents/` — `ctxline-agents`, subagent rows → `.claude/rules/agents-plugin.md`.

Working on a plugin → read its rule first; change makes it wrong → update it in the same change.

## Site

`sites/` = https://ctxline.js.org: Astro + Starlight, own `package.json`, not in npm `files`. `npm run dev` / `npm run check` (types) / `npm run build` inside `sites/`.

- `docs/` is its `publicDir`: `CNAME` + `assets/`, served at `/assets/...`. README and the npm page link there too → never move or rename.
- Demos run the shipped code, so they can't drift: statusline = `renderStatusLine()` at build time (`src/lib/statusline.ts`), subagent rows = `plugins/ctxline-agents/` hook, pet = `plugins/ctxline-desktop/hooks/pet.ts`, theme names, accents + backgrounds = `plugins/ctxline-desktop-themes/hooks/looks.ts` + `scenes.ts`. Renaming/moving one of those exports breaks the site build.
- Landing = `src/pages/index.astro` + `src/components/landing/`. Docs = `src/content/docs/docs/*.mdx`; they repeat README sections → change both.
- Colors: `src/styles/theme.css`, dark + cream light. Browser theme decides until the header toggle is pressed. Terminals, demos and theme art follow the mode too → no hard-coded surface colors in components.
- Deploy: `.github/workflows/site.yml` on push to `main`. Pages source must be "GitHub Actions"; custom domain lives in the Pages settings.

## Keep in sync when `statusline.js` changes

`statusline.js` is source of truth; these files mirror it — change in the same edit or CI/release/site drifts. After any edit run `npm test` + `npm run preview`.

| file | mirrors | trap |
|---|---|---|
| `scripts/preview.js` | cache seed, `render()` params, stdin input | — |
| `test/render.test.js` | visible labels / percentages / colors / order | ANSI `colors` constants atop the file |
| `docs/assets/preview.svg` | statusline `<tspan>` runs (README + site) | generated — run `npm run preview:svg`, never hand-edit |
| `sites/src/lib/statusline.ts` | `H`/`W` format, segment order, new ANSI codes (`ansi.ts`) | rest is a real render; unknown ANSI code fails the site build |
| `sites/` text | `src/data/segments.ts`, slider labels in `Hero.astro`, `docs/segments.mdx` thresholds, `docs/how-it-works.mdx` timings | hand-written, no test |
| `CLAUDE.md` | format diagram + legend (top), timing/TTL numbers, stdin fields, export list | the Invariants block hard-codes constants — grep it for any number you change |
| `package.json` | `version` ↔ the `VERSION` constant | test-enforced; an outdated `VERSION` nudges forever (or never) |
| `plugins/ctxline-desktop/hooks/register.tsx` | usage/context/scoped color thresholds, `parseScopedLimits` | hand-copied — `plugins/ctxline-desktop/tests/` pins the plugin's numbers but never reads `statusline.js`: change both + the test |
| `plugins/ctxline-agents/hooks/register.ts` | colors, context thresholds, effort highlighting | hand-copied, no drift test; subagent rows in `preview.svg` are a hand-authored mock of this file |

Triggers: visible output change → test assertions + `npm run preview:svg`; cache shape or stdin fields → both seeds; timing/TTL constants or `module.exports` → the Invariants block above; version bump → `VERSION` in `statusline.js` too.

`test/fixture.js` backs test + preview (fake HOME, cache seeds, spawn wrappers). Harness options: `.claude/skills/restyle-statusline/SKILL.md`.

## License

- Root `LICENSE` = MIT: statusline, installers, plugins (except `make-colors.*`, see `plugins/ctxline-desktop-themes/NOTICE`). Keep the file plain MIT, no added terms → GitHub and npm detect it by text.
- `sites/` = all rights reserved (`sites/LICENSE`); forks for contributing allowed, hosting it not.
- ctxline name + logo = reserved (`TRADEMARKS.md`, lists the logo files in `docs/assets/`). New logo or banner file → add it there.
- Same terms repeated in: README "License", `.github/npm-readme.md`, `SiteFooter.astro`.

## Non-goals — do not re-propose

- Merging the two caches, or the two duration formatters (usage countdown vs subagent elapsed): two callers each, differing validators/units/TTLs. Revisit on a third caller.
- Atomic `lastAttempt` cooldown: check+claim aren't cross-process atomic; worst case is a few extra API calls, never a bad render. A file lock + multi-process test contradicts single-file/zero-dep.

## Installers

`bin/install.js`, `install.sh`, `install.ps1` — behavior change → all three. `test/installers.test.js` runs the same cases against each (`install.sh` skipped on Windows, `install.ps1` elsewhere).

- Write `statusLine` (path quoted); delete `subagentStatusLine` only when it points at our hook (Claude Code warns while it is set).
- Unparseable or non-object (`null`, array, scalar) `settings.json` → abort, file untouched (BOM and empty file are fine).
- `install.ps1` must run on Windows PowerShell 5.1: no `-AsHashtable`; read/write settings via `[System.IO.File]` (5.1 defaults to ANSI).
- `npx ctxline-claude uninstall` removes only our keys (guarded, backed up), the hook, and the cache. The shell installers only print manual-removal steps.

## Distribution

`statusline.js` is fetched verbatim from GitHub `main` by `install.sh`/`install.ps1` and copied by `bin/install.js` — a change on `main` ships to anyone re-running the installers; keep `main` releasable. `package.json` `files` whitelists what publishes.

Version bump: `version` in `package.json` + `VERSION` in `statusline.js`, on `main`.
