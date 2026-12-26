---
paths:
  - "plugins/ctxline-agents/**"
---

# Agents plugin (`ctxline-agents`)

Draws the subagent rows. Replaces the deprecated `subagentStatusLine` setting (issue #78). Release zip: `ctxline-claude-code-agent-v<version>.zip`.

- `hooks/register.ts`: one `ui.render` hook on `AgentRow` (Claude Code v2.1.326+), sets `props.body`, the one render prop that takes ANSI. No state, no network.
- Old `subagentStatusLine` still configured → its text arrives in `props.body`; the plugin overwrites it.
- `label` can be a multi-line progress summary → collapse whitespace, clip to `props.columns` so the numbers stay visible.
- Rows redraw only when a prop changes (token counts: every 5s) → elapsed doesn't tick every second.
- Desktop (Background tasks) and VS Code are in the type declarations; desktop untested.
- Colors, effort highlighting, context thresholds hand-copied from `statusline.js`, no drift test → change both.
- Row format change → update the hand-authored rows in `docs/assets/preview.svg`. The site calls the registered hook itself (`sites/src/lib/agent-rows.ts`).

## Ship + validate

- Bump `version` in `plugins/ctxline-agents/.claude-plugin/plugin.json` with every change meant to ship.
- `claude plugin validate ./plugins/ctxline-agents`, `claude plugin test ./plugins/ctxline-agents`; both in CI.
- Try live: `claude --plugin-dir ./plugins/ctxline-agents`, start a subagent.
