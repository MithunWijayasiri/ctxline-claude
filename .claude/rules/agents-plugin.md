---
paths:
  - "agents/**"
---

# Agents plugin (`ctxline-agents`)

Draws the subagent rows as a mod, replacing the `subagentStatusLine` setting that Claude Code deprecated (issue #78). Source of truth for the row. Released as `ctxline-claude-code-agent-v<version>.zip`. Own `version` in `agents/.claude-plugin/plugin.json`.

Keep current: an `agents/` change that makes anything here wrong → update this file in the same change.

## How it works

- `hooks/register.ts` — one `ui.render` hook on `AgentRow` (Claude Code v2.1.326+), sets `props.body`, the one render prop that takes ANSI. No state, no network.
- `subagentStatusLine` still configured (own or old install) → its text arrives in `props.body`; the plugin overwrites it.
- `label` can be a multi-line progress summary → whitespace collapsed, clipped to `props.columns` so the numbers stay visible.
- Rows redraw when a prop changes; token counts are read every 5s → elapsed doesn't tick every second.
- Surfaces: type declarations list terminal, desktop (Background tasks) and VS Code; the docs' render-site table omits desktop. Desktop untested.

## Mirrors

Colors, effort highlighting and context thresholds hand-copied from `statusline.js`, no drift test → change both together. Example rows in `docs/index.html` and `docs/assets/preview.svg` are hand-authored → row format change updates them.

## Ship + validate

- Bump `version` with every change meant to ship.
- `claude plugin validate ./agents`, `claude plugin test ./agents`; both in CI.
- Try live in the terminal: `claude --plugin-dir ./agents`, start a subagent.
