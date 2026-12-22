---
paths:
  - "agents/**"
---

# Agents plugin (`ctxline-agents`)

Draws the subagent rows as a mod, replacing the deprecated `subagentStatusLine` setting (issue #78). Own `version` in `agents/.claude-plugin/plugin.json`.

Keep current: an `agents/` change that makes anything here wrong → update this file in the same change.

## How it works

- `hooks/register.ts` — one `ui.render` hook on `AgentRow` (Claude Code v2.1.326+), sets `props.body`, the one render prop that takes ANSI. No state, no network.
- `subagentStatusLine` also configured → its text arrives in `props.body`; the plugin overwrites it.
- `label` can be a multi-line progress summary → whitespace collapsed, clipped to `props.columns` so the numbers stay visible. `statusline.js` doesn't clip.
- Rows redraw when a prop changes; token counts are read every 5s → elapsed doesn't tick every second.
- Surfaces: type declarations list terminal, desktop (Background tasks) and VS Code; the docs' render-site table omits desktop. Desktop untested.

## Mirrors

Row format, colors and context thresholds hand-copied from `renderSubagentTask` in `statusline.js`, no drift test → change both together.

## When Claude Code drops `subagentStatusLine`

- Remove `subagent` mode from `statusline.js` with its tests, preview and docs. This plugin becomes the source of truth for the row.
- Remove the `subagentStatusLine` writes from all three installers. Installers are frozen → ask first.
- Keep uninstall removing the old key.

## Ship + validate

- Bump `version` with every change meant to ship.
- `claude plugin validate ./agents`, `claude plugin test ./agents`; both in CI.
- Try live in the terminal: `claude --plugin-dir ./agents`, start a subagent.
