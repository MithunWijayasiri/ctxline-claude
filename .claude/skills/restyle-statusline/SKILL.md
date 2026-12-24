---
name: restyle-statusline
description: Use when changing the statusline's visible design (layout, segments, labels, colors, bars, countdowns), its cache shape or stdin fields, or when mirroring a statusline.js change into tests, preview, SVG, or site. Handles edit points and test-harness options.
---

# Restyle statusline

Mirror files and traps: `CLAUDE.md` → "Keep in sync when `statusline.js` changes"; edit them in the same pass. Beyond that table:

- `test/render.test.js`: label regexes (e.g. `/C\d+ /`, `/H\d+\b/`).
- `docs/assets/preview.svg`: only the main statusline `<text>` is generated; the rest (window chrome, prompt lines, subagent row) is hand-authored.
- `sites/`: lines are real renders (`src/lib/statusline.ts`). New or moved segment → `src/data/segments.ts` and the index-based picks in `Hero.astro`, `Signals.astro`, `SegmentTable.astro`; then `npm run build` in `sites/`.

After edits: `npm test` + `npm run preview` + `npm run preview:svg`. All must pass + look right.

## Current format

```text
dir ⎇ branch ↑N↓M │ model · effort │ C45 ███░░░ │ H14 ↺ 4h20m │ W31 ↺ 2d13h │ F86 ↺ 2d13h │ $44.21
⬆ 1.7.0 available · npx ctxline-claude@latest
```

- Labels live inside the builders (`renderContextBar`/`buildUsageBar`), not as prefixes in `renderStatusLine`. Scoped label = initial from `scope.model.display_name` (`parseScopedLimits`) — never hardcode a model list.
- `↑N↓M` (↑ green / ↓ red) is part of the branch string, not a segment. Zero side omitted.
- The `⬆` row is not a segment: appended after `layout()`, so it never affects wrap math. Three variants, one shown at a time: `renderUpdatedLine` (just self-installed; shown instead of the others while the cache's `updatedTo` equals `VERSION`, for `UPDATED_NOTICE_MS` from first render), `renderUpdateLine` (nudge), `renderLegacySubagentLine` (our `subagentStatusLine` still in `settings.json`).

| segment | source |
|---|---|
| dir | basename of stdin `workspace.current_dir` |
| branch | `.git/HEAD` read directly, no subprocess (`resolveGitDir` walks up; worktree `.git` file + detached HEAD → short sha) |
| `↑N↓M` | `getGitAheadBehind` — the only `git` subprocess, cache-fronted by `git-cache.json` |
| model · effort | stdin `model.display_name` + `effort.level` |
| `C` | stdin `context_window.remaining_percentage` |
| `H` / `W` | stdin `rate_limits` via `buildUsageFromStdin`, else the OAuth `/usage` API via `usage-cache.json` |
| scoped weekly | `/usage` API only — never stdin |
| `$` | stdin `cost.total_cost_usd`, no network/cache |
| `⬆` row | `update-cache.json`, plus `settings.json` for the legacy subagent row — the render path never fetches |

## Responsive wrap

`layout(line1Parts, line2Parts, cols)` splits when visible width > `cols - WIDTH_MARGIN`, `cols` is a positive number, and line 2 is non-empty:

- line 1 = dir/branch + model/effort + `C`
- line 2 = `H`/`W`/scoped + `$`

Adding or moving a segment → pick its line in `renderStatusLine`, not just its position. `outputFallback()` passes no `cols` → stays single-line. `visibleWidth()` strips ANSI by regex → an escape sequence it doesn't cover breaks wrap math.

## Opt-out names are part of the visible contract

Renaming a segment → update the `CTXLINE_DISABLE` checks (names in `CLAUDE.md`), the test `disable` opt, preview's opt-out scenario, and the docs. `autoupdate` turns off self-install only; the nudge stays.

## Colors (three schemes, kept separate on purpose)

| | Thresholds |
|---|---|
| context (`renderContextBar`) | green <50 / yellow <65 / orange <80 / red ≥80 |
| usage `H`/`W` (`getUsageColor`) | green <60 / yellow <80 / orange <90 / red ≥90 |
| model-scoped (`getScopedColor`) | orange <90 / red ≥90 — passed as `buildUsageBar`'s optional 4th arg |

- Scoped limits are deliberately flat so `H W O F` reads as two groups, not four severities; red ≥90 flags a cap about to block its model.
- Effort: only `max` (red) and `ultracode` (purple) highlighted; rest dim.
- ANSI codes: `colors` in `statusline.js`. New color → add it to `scripts/preview-svg.js`'s `ANSI_HEX` too, or `npm run preview:svg` silently uses the default text color.
- SVG/HTML palette: green `#3fb950` (svg) / `#7ec77f` (`--green` html) · orange `#f0883e` · behind `#f85149` · empty cell `#2d333b` · dim `#7d8590` · separator `#30363d` · dir/accent `#d97757`.
- Bar glyphs are Unicode escapes in `statusline.js` code, literal `█`/`░` in comments, SVG, HTML, and tests → match the right form when editing.

## Test harness (`test/fixture.js`)

- `run()` (`test/render.test.js`) opts: `columns` (unset → single line), `disable`. Preview's `render()` takes the same plus `models` (`[{ label, percentage, resetsInMin }]`) and `update: '<version>'`.
- Scoped limits render only from the seeded usage cache → restyling them needs the seed updated too.
- `makeHome()` seeds a `latest`-less `update-cache.json` stamped now → tests stay offline, no nudge. Override with `seedUpdateCache(home, { latest, checkedAt, lastAttempt, ...extra })` (`extra`: `updatedFrom`/`updatedTo`/`updatedShownAt`). Self-install never runs in tests.
- Git ahead/behind tests need real `git` (skipped if absent) and a fresh HOME per test, to isolate `git-cache.json`.

## Render to verify

```bash
echo '{"model":{"display_name":"Opus 5.5"},"workspace":{"current_dir":"/tmp/my-project"},"session_id":"t","context_window":{"remaining_percentage":55},"effort":{"level":"high"},"cost":{"total_cost_usd":44.21},"rate_limits":{"five_hour":{"used_percentage":81,"resets_at":'$(($(date +%s)+8460))'},"seven_day":{"used_percentage":31,"resets_at":'$(($(date +%s)+223200))'}}}' | node statusline.js
```

`COLUMNS=40` in front of `node` checks the wrap, `CTXLINE_DISABLE=usage,cost` the opt-out.
