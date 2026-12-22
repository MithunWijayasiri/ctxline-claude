---
name: local-themes-test
description: Use when a contributor wants to try working-tree desktop-themes/ changes (ctxline-desktop-themes) live in the Claude desktop app before release. Handles loading the working tree, a test checklist, and reverting. Not for desktop/ → local-claudedesktop-test.
---

# Local themes plugin test

## 1. Load the working tree

Follow step 1 of `.claude/skills/local-claudedesktop-test/SKILL.md` with `<dir>` = `desktop-themes`, `<plugin>` = `ctxline-desktop-themes`. Leave an installed `ctxline-desktop` on — themes must work alongside it.

The theme is set at `session.start` → sessions already open before the restart show nothing. Themes show in Code sessions only, never on the home screen or in Chat.

## 2. Test

Command:
- `/ctxtheme` → `Current theme: <Name>` (or `off (the app’s own look)`), then every style in `STYLE_IDS`; `(current)` on the pick, `(default)` on dusk. Markdown drawn, no raw `**` or backticks.
- No saved pick → Dusk at session start.
- `/ctxtheme <style>` for each → palette + backdrop change at once; `Switched to <Name>. It stays on for new sessions.`
- ` Ember ` (case, spaces) → works. Unknown name → `No style called “<x>”. Pick one of: …`.
- `/ctxtheme off` → app's own look; new session stays off.
- New Code session or `/resume` → pick re-applied. `/clear` → background gone for that session (known limit).

Look:
- Each backdrop draws; text over it readable in chat, prompt box, sidebar.
- `phoenix`: disk never crosses the halo; narrow/tall window crops the left, hole stays.
- App light mode → light palette and backdrop.

Untested, record findings in `.claude/rules/desktop-themes.md`: theme after `/branch`; which mode the backdrop follows when app and OS differ.

Saving a file in `hooks/` → hot reload re-applies the saved pick with the new code.

## 3. Errors

- `/ctxtheme` missing from the slash menu → plugin not loaded: check the generated files' timestamps, path escaping, and app version (step 1).
- Theme set but not drawn → reply `…nothing shows it here yet: <reason>`; debug log `<style>: not drawn: <reason>`.
- Command threw → `ctxline themes could not switch the theme. Try again.`
- Not saved → `It couldn’t be saved, so new sessions won’t keep it.`
- Whole theme silently dropped → a `Desktop won't paint` palette problem; run `claude plugin test ./desktop-themes`.
- Backdrop blank or the app's own → scene id not a style id, or surface not `desktop`/`mobile`.

## 4. Revert

First, in a Code session: `/ctxtheme off`. Skipped → app keeps the theme's colors after the plugin is gone (issue #75).

Then step 3 of `.claude/skills/local-claudedesktop-test/SKILL.md`, same `<dir>` and `<plugin>`.
