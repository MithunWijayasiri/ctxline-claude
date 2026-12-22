---
name: local-statusline-test
description: Use when a contributor wants to try working-tree statusline.js changes live in Claude Code before raising a PR. Handles pointing statusLine at the working tree, then reverting to the installed hook.
---

# Local statusline test

Edits only the contributor's own `~/.claude/settings.json`.

## 1. Load the working tree

Claude Code runs whatever branch is checked out, on every render, with session JSON on stdin → only a branch you trust, and keep it checked out while testing.

Before editing, save whether the file exists, whether `statusLine` exists, and its whole value. Then change only `command`, keeping other fields (`padding` etc.). Path quoted (home dirs with spaces), forward slashes on Windows (`\G` is an invalid JSON escape):

```json
"statusLine": { "type": "command", "command": "node \"<repo-abs-path>/statusline.js\"" }
```

Tell the contributor to restart Claude Code (settings are read at startup). Later `statusline.js` edits render live.

## 2. Test

- Re-renders on activity, not on resize alone. Resize, then send a message → narrow wraps usage/cost/task to line 2; wide → single line.
- Truncates a char or two before wrapping (Claude Code reserves edge columns) → raise `WIDTH_MARGIN` in `statusline.js` from `0` to `2`-`4`. Wraps right at the edge → leave it.

## 3. Revert

Restore the saved value exactly; delete `statusLine`, or the file, if step 1 created it. Restart Claude Code.
