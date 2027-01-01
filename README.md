<p align="center">
  <img src="docs/assets/apple-touch-icon.png" width="64" height="64" alt="">
</p>

<h1 align="center">Claude Code Statusline</h1>

<p align="center">
  A lightweight, zero-config statusline for Claude Code.
</p>

<p align="center">
  <a href="https://github.com/MithunWijayasiri/ctxline-claude/stargazers"><picture><source media="(prefers-color-scheme: dark)" srcset="https://www.shieldcn.dev/github/stars/MithunWijayasiri/ctxline-claude.svg?variant=secondary&amp;size=sm&amp;mode=dark"><img alt="GitHub Stars" src="https://www.shieldcn.dev/github/stars/MithunWijayasiri/ctxline-claude.svg?variant=secondary&amp;size=sm&amp;mode=light"></picture></a>
  <a href="https://github.com/MithunWijayasiri/ctxline-claude/graphs/contributors"><picture><source media="(prefers-color-scheme: dark)" srcset="https://www.shieldcn.dev/github/contributors/MithunWijayasiri/ctxline-claude.svg?variant=secondary&amp;size=sm&amp;mode=dark"><img alt="Contributors" src="https://www.shieldcn.dev/github/contributors/MithunWijayasiri/ctxline-claude.svg?variant=secondary&amp;size=sm&amp;mode=light"></picture></a>
  <a href="https://github.com/MithunWijayasiri/ctxline-claude/commits/main"><picture><source media="(prefers-color-scheme: dark)" srcset="https://www.shieldcn.dev/github/last-commit/MithunWijayasiri/ctxline-claude.svg?variant=secondary&amp;size=sm&amp;mode=dark"><img alt="Last commit" src="https://www.shieldcn.dev/github/last-commit/MithunWijayasiri/ctxline-claude.svg?variant=secondary&amp;size=sm&amp;mode=light"></picture></a>
  <a href="https://ko-fi.com/mithunwijayasiri"><picture><source media="(prefers-color-scheme: dark)" srcset="https://www.shieldcn.dev/badge/Ko--fi-support-FF5E5B.svg?logo=kofi&amp;variant=secondary&amp;size=sm&amp;mode=dark"><img alt="Ko-fi" src="https://www.shieldcn.dev/badge/Ko--fi-support-FF5E5B.svg?logo=kofi&amp;variant=secondary&amp;size=sm&amp;mode=light"></picture></a>
  <br>
  <a href="https://www.npmjs.com/package/ctxline-claude"><picture><source media="(prefers-color-scheme: dark)" srcset="https://www.shieldcn.dev/npm/ctxline-claude.svg?variant=secondary&amp;size=xs&amp;mode=dark"><img alt="npm Version" src="https://www.shieldcn.dev/npm/ctxline-claude.svg?variant=secondary&amp;size=xs&amp;mode=light"></picture></a>
  <a href="https://www.npmjs.com/package/ctxline-claude"><picture><source media="(prefers-color-scheme: dark)" srcset="https://www.shieldcn.dev/npm/dm/ctxline-claude.svg?variant=secondary&amp;size=xs&amp;mode=dark"><img alt="npm Monthly Downloads" src="https://www.shieldcn.dev/npm/dm/ctxline-claude.svg?variant=secondary&amp;size=xs&amp;mode=light"></picture></a>
  <a href="https://www.npmjs.com/package/ctxline-claude"><picture><source media="(prefers-color-scheme: dark)" srcset="https://www.shieldcn.dev/npm/dt/ctxline-claude.svg?variant=secondary&amp;size=xs&amp;mode=dark"><img alt="npm Total Downloads" src="https://www.shieldcn.dev/npm/dt/ctxline-claude.svg?variant=secondary&amp;size=xs&amp;mode=light"></picture></a>
</p>

<p align="center">
  <img src="docs/assets/preview.svg" alt="Claude Code Statusline">
</p>

Shows your directory, git branch, model, context window, 5-hour and weekly usage limits, and session cost in one line under the Claude Code prompt.

## Contents

- [Install](#install)
- [What it shows](#what-it-shows)
- [Configuration](#configuration)
- [Update](#update)
- [Uninstall](#uninstall)
- [Subagent rows](#subagent-rows)
- [Claude desktop app](#claude-desktop-app)
- [FAQ](#faq)

## Install

```bash
npx ctxline-claude     # or: bunx ctxline-claude
```

Restart Claude Code or start a new session.

> [!TIP]
> Want a row for each running subagent too? Install the [`ctxline-agents` plugin](#subagent-rows).

<details>
<summary>Other install methods</summary>

Clone and run the installer:

```bash
git clone https://github.com/MithunWijayasiri/ctxline-claude.git
cd ctxline-claude
./install.sh      # macOS / Linux
./install.ps1     # Windows (PowerShell)
```

Or install by hand. Download the script:

```bash
mkdir -p ~/.claude/hooks
curl -o ~/.claude/hooks/statusline.js https://raw.githubusercontent.com/MithunWijayasiri/ctxline-claude/main/statusline.js
chmod +x ~/.claude/hooks/statusline.js
```

Then add this to `~/.claude/settings.json`:

```json
{
  "statusLine": {
    "type": "command",
    "command": "node ~/.claude/hooks/statusline.js"
  }
}
```

</details>

## What it shows

| Segment | Detail |
|---|---|
| Directory | Current working directory |
| Branch | Git branch, plus `↑N↓M` commits ahead / behind upstream |
| Model | Active model and effort level |
| `C` Context | Bar of context window used |
| `H` 5-hour | 5-hour usage limit and reset countdown |
| `W` Weekly | Weekly usage limit and reset countdown |
| Model limit | Weekly limit for one model, if your account has one, labeled by the model's initial (`F` = Fable) |
| `$` Cost | Session cost in USD |

Segments past model and context appear only when there is data for them. Usage limits show for Pro/Max subscriptions only. Bars change color as you near a limit. On a narrow terminal the line wraps to two, on Claude Code v2.1.153 or later.

## Configuration

To hide segments, set `CTXLINE_DISABLE` to a comma-separated list of:

| Name | Hides |
|---|---|
| `branch` | Branch and ahead / behind |
| `effort` | Effort level |
| `cost` | Session cost |
| `usage` | 5-hour, weekly, and model limits |
| `autoupdate` | Auto-update. You get an upgrade notice instead |
| `update` | Auto-update and the upgrade notice |

Directory, model, and context always show.

Set it in `~/.claude/settings.json` so it works on every OS:

```json
{
  "env": {
    "CTXLINE_DISABLE": "cost,effort"
  }
}
```

Or export it in your shell before running `claude`. Restart Claude Code to apply either one.

## Update

ctxline updates itself. Every 3 days a background process checks npm. When a newer release is out, it downloads it from GitHub and swaps it in. The statusline then shows `⬆ ctxline updated <old> → <new>` for 5 seconds. If your settings still have the old `subagentStatusLine`, a row with the command that removes it stays until you run it.

To update by hand:

```bash
npx ctxline-claude@latest
```

## Uninstall

```bash
npx ctxline-claude uninstall
```

This backs up `settings.json`, removes the `statusLine` entry from it (plus `subagentStatusLine` if an older install added it), deletes the script, and clears the cache. It leaves other statuslines alone.

<details>
<summary>Manual uninstall</summary>

Remove the `statusLine` block (and `subagentStatusLine`, if present) from `~/.claude/settings.json`. The installer left a backup at `settings.json.backup.<n>`. Then delete the script:

```bash
# macOS / Linux
rm ~/.claude/hooks/statusline.js
rm -f ~/.claude/cache/usage-cache.json
```

```powershell
# Windows (PowerShell)
Remove-Item "$env:USERPROFILE\.claude\hooks\statusline.js"
Remove-Item "$env:USERPROFILE\.claude\cache\usage-cache.json" -ErrorAction SilentlyContinue
```

</details>

## Subagent rows

To get the subagents panel rows (name, model, effort, context bar and elapsed time for each running subagent), install the `ctxline-agents` plugin. The statusline installer doesn't include them. The plugin needs Claude Code v2.1.326 or later.

```
/plugin marketplace add MithunWijayasiri/ctxline-claude
/plugin install ctxline-agents@ctxline
```

Start a new session to see it.

> [!NOTE]
> Upgrading from 1.7.7 or earlier? The installer used to set `subagentStatusLine`, which Claude Code has deprecated and warns about. Run `npx ctxline-claude@latest` to remove it, or delete that block from `~/.claude/settings.json`. Auto-update doesn't change your settings, so the statusline shows a reminder until the block is gone.

Update with `claude plugin update ctxline-agents@ctxline`, or [turn on auto-update](#claude-desktop-app). To remove it, run `claude plugin uninstall ctxline-agents@ctxline`. Source is in [`plugins/ctxline-agents/`](plugins/ctxline-agents/).

## Claude desktop app

The desktop app's Code tab doesn't run statusline scripts, so ctxline has a separate plugin for it, `ctxline-desktop`.

<p align="center">
  <img src="docs/assets/desktop-preview.svg" alt="ctxline in the Claude desktop app">
</p>

Install it from **Plugins → Add → Add Marketplace** with `MithunWijayasiri/ctxline-claude`, or run:

```
/plugin marketplace add MithunWijayasiri/ctxline-claude
/plugin install ctxline-desktop@ctxline
```

The plugin adds, above the prompt:

- A pixel Claude pet. It types, looks around or thinks to match what Claude is doing, and falls asleep after an hour idle. Then the folder, branch, commits ahead / behind, and what Claude is doing now: the tool and elapsed time, or the last turn's length and tool count.
- On the right, the cache hit rate, context tokens used out of the window, and how much of the 5-hour and weekly limits is used. Plans with a model-specific limit, such as Fable, show that one too.
- A thin line under the row that fills as the context window does, going from green to red.

> [!IMPORTANT]
> **Third-party plugins don't auto-update by default**, so you'll stay on the version you installed. The **Update** button in `/plugin` only updates once. To turn on auto-update, set `autoUpdate` in `~/.claude/settings.json`:
>
> ```json
> "extraKnownMarketplaces": {
>   "ctxline": {
>     "source": { "source": "github", "repo": "MithunWijayasiri/ctxline-claude" },
>     "autoUpdate": true
>   }
> }
> ```
>
> Or paste this into Claude Code to do it for you:

```text
Turn on auto-update for the ctxline plugin marketplace: in ~/.claude/settings.json, set extraKnownMarketplaces.ctxline.autoUpdate to true (if there is no ctxline entry, add one with source github, repo MithunWijayasiri/ctxline-claude). Then run: claude plugin update ctxline-desktop@ctxline
```

To update by hand, run `claude plugin update ctxline-desktop@ctxline`. To remove it, run `claude plugin uninstall ctxline-desktop@ctxline`. Source is in [`plugins/ctxline-desktop/`](plugins/ctxline-desktop/).

### Themes

A second plugin, `ctxline-desktop-themes`, adds seven accent colors and three still backgrounds, in any mix. Light and dark follow the app.

<p align="center">
  <img src="docs/assets/desktop-themes-preview.jpg" alt="Four ctxline themes: Orange on Dots, Blue on Contour, Green on Ember and Purple on Dots">
</p>

```
/plugin install ctxline-desktop-themes@ctxline
```

Open a new Code session to see it. `/ctxtheme-accent <color>` switches to `orange` (default), `yellow`, `green`, `teal`, `blue`, `purple` or `pink`. `/ctxtheme-bg <background>` switches to `dots` (default), `contour` or `ember`. Turn off with `/ctxtheme-accent off`. Your picks carry over to new sessions.

> [!NOTE]
> - `/clear` removes the background for that session. A new session brings it back.
> - Only one theme plugin can be on at a time.
> - Permission prompts, the terminal pane and the Changes panel keep the app's look. The theme API doesn't reach them yet.

Update with `claude plugin update ctxline-desktop-themes@ctxline`. To remove it, run `/ctxtheme-accent off` in a desktop app Code session first (not the terminal), then `claude plugin uninstall ctxline-desktop-themes@ctxline`. Otherwise the app keeps the last theme's colors. Source is in [`plugins/ctxline-desktop-themes/`](plugins/ctxline-desktop-themes/).

## FAQ

<details>
<summary>Does it use tokens?</summary>

No. Claude Code draws the statusline in your terminal and never sends it to the model.

</details>

<details>
<summary>Does it slow Claude Code down?</summary>

No. Most renders read a local cache. Usage comes from the session data Claude Code passes in, and the usage API is called only when that is missing, at most once every 30 seconds. The git check runs at most every 5 seconds and has a time limit. If anything fails, the line still prints.

</details>

<details>
<summary>Is the cost my actual bill?</summary>

No, if you're on Pro or Max. It's what the session would cost at API prices, as Claude Code computes it. API-key users pay this amount.

</details>

<details>
<summary>What does it send over the network?</summary>

- **Usage.** Only when the session data has no usage numbers, it calls Anthropic's usage API (the one `/usage` uses) with your local OAuth token. It caches only the percentages, never the token. API-key users skip this.
- **ctxline desktop.** When a session starts and every 30 seconds, it calls the same usage API for model-specific limits (like Fable) through Claude's own login, so the plugin never sees the token. It keeps only the percentages. API-key users skip this.
- **Agents plugin.** Nothing.
- **Themes plugin.** Nothing. It only saves your color and background choice in Claude's plugin storage on your machine.
- **Updates.** Every 3 days it asks the npm registry for the latest version number. When it installs an update, it downloads the script from GitHub. Neither request carries session data or credentials. `CTXLINE_DISABLE=update` turns both off.

</details>

## Support

If ctxline is useful to you, you can support it on [Ko-fi](https://ko-fi.com/mithunwijayasiri).

## Credits

Thanks to [@TahaSabir0](https://github.com/TahaSabir0) for the base config.

## License

The statusline, installers and plugins are [MIT](LICENSE) licensed: fork them, change them, publish your own version. The one exception is two files in the themes plugin that come from Claude Code, listed in its [NOTICE](plugins/ctxline-desktop-themes/NOTICE).

Not covered by MIT:

- **The ctxline name and logo.** Use your own for your version. See [TRADEMARKS.md](TRADEMARKS.md).
- **The website** in [`sites/`](sites/). All rights reserved. See [sites/LICENSE](sites/LICENSE).
