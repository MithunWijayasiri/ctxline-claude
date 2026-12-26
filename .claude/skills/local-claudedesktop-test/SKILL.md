---
name: local-claudedesktop-test
description: Use when a contributor wants to try working-tree plugins/ctxline-desktop/ changes (ctxline-desktop) live in the Claude desktop app before release. Handles loading the working tree, a test checklist, and reverting. Not for plugins/ctxline-desktop-themes/ → local-themes-test.
---

# Local desktop plugin test

Edits only the contributor's own `~/.claude/settings.json`. Steps 1 and 3 are shared with `local-themes-test`: `<plugin>` = `ctxline-desktop` or `ctxline-desktop-themes`, `<dir>` = `plugins/<plugin>`.

## 1. Load the working tree

The app runs whatever branch is checked out, in every Code session → only a branch you trust, and keep it checked out while testing.

Before editing, save for the revert: whether `env`, `env.CLAUDE_CODE_PLUGIN_DIRS`, `env.CLAUDE_CODE_PLUGIN_DIR_WATCH`, `enabledPlugins` and `enabledPlugins["<plugin>@ctxline"]` exist, and their values. Then merge in (other keys untouched):

```json
"env": {
  "CLAUDE_CODE_PLUGIN_DIRS": "<repo-abs-path>/<dir>",
  "CLAUDE_CODE_PLUGIN_DIR_WATCH": "1"
},
"enabledPlugins": { "<plugin>@ctxline": false }
```

- `CLAUDE_CODE_PLUGIN_DIRS` already set → append our path (separator `;` on Windows, `:` on Unix); already listed → leave it. Another checkout of the same plugin listed → remove it for the test. Note what this step added or removed.
- Absolute or `~`-prefixed path; relative ones are skipped. Windows: JSON-escaped backslashes (`C:\\Github\\ctxline\\plugins\\ctxline-desktop`); forward slashes untested.
- Marketplace copy is disabled because it has the same plugin name. Don't use a local marketplace instead: its name clashes with the installed `ctxline` one.
- Needs Claude Code v2.1.280 (`PLUGIN_DIRS`) / v2.1.287 (`DIR_WATCH`, hot reload). The app runs its own copy, not the CLI's: last `[CCD] session spawn on required_version:<version>` line in `%LOCALAPPDATA%\Claude\Logs\main.log`.

Tell the contributor to fully quit and reopen the app (settings are read at startup), then open a new Code session. Later saves reload live.

The engine writes `<dir>/tsconfig.json` and `<dir>/.claude-plugin/types/` (gitignored, leave them); fresh timestamps after the restart confirm the plugin loaded. `npx -y -p typescript tsc -p <dir>` works only once they exist. Anything else new under `<dir>/` → don't commit; ask.

## 2. Test

- Before the first turn: `ready · no turns yet`, no `cache` item.
- During a turn: spinner + tool + detail + elapsed; pet acts out the tool. Idle: `last turn <dur> · N tool(s)`.
- Rows match the layout in `.claude/rules/desktop-plugin.md`. No `⎇ <branch>` on detached HEAD; no `↑N↓M` when in sync; `H`/`W` only when available; model limit (`F`) only with a subscription login.
- Long folder (>24) / branch (>32) / tool detail (>40): cut with `…`, one line, numbers on the right whole.
- Context line: full width, fills to context % used, green → red.
- Nothing from the plugin in the footer below the prompt.

Errors: dim transcript line `ctxline-desktop: ui.render (AbovePrompt) refused: <reason>; the engine drew its own`, or toasts.

## 3. Revert

Undo only what step 1 changed; leave anything else changed since:
- `CLAUDE_CODE_PLUGIN_DIRS` → remove our path and its separator if step 1 added it; put back any checkout step 1 removed; delete the key if now empty and it didn't exist before.
- `CLAUDE_CODE_PLUGIN_DIR_WATCH`, `enabledPlugins["<plugin>@ctxline"]` → saved value, or delete the key if it didn't exist.
- `env` / `enabledPlugins` → delete if it didn't exist before and is now empty.

Fully quit and reopen the app.
