---
name: local-themes-test
description: Use when a contributor wants to try working-tree plugins/ctxline-desktop-themes/ changes (ctxline-desktop-themes) live in the Claude desktop app before release. Handles loading the working tree, a test checklist, and reverting. Not for plugins/ctxline-desktop/ → local-claudedesktop-test.
---

# Local themes plugin test

## 1. Load the working tree

Follow step 1 of `.claude/skills/local-claudedesktop-test/SKILL.md` with `<plugin>` = `ctxline-desktop-themes`. Leave an installed `ctxline-desktop` on — themes must work alongside it.

The theme is set at `session.start` → sessions already open before the restart show nothing. Themes show in Code sessions only, never on the home screen or in Chat.

## 2. Test

Commands:
- `/ctxtheme-accent` → `Current theme: <Color> on <Background>` (or `off (the app’s own look)`), then every color in `COLOR_IDS`; `(current)` on the pick, `(default)` on orange. Markdown drawn, no raw `**` or backticks.
- `/ctxtheme-bg` → `Current background: <Name>`, then every background in `BACKGROUND_IDS`; `(default)` on dots.
- No saved pick → Orange on Dots at session start.
- `/ctxtheme-accent <color>` for each → palette + background color change at once; `Switched to <Name>. It stays on for new sessions.`
- `/ctxtheme-bg <background>` for each → background changes, color stays.
- ` Blue ` (case, spaces) → works. Unknown name → `No color called “<x>”. Pick one of: …` / `No background called “<x>”. …`.
- `/ctxtheme-accent off` → app's own look; new session stays off. `/ctxtheme-bg contour` while off → `Themes are off…`; next color shows it.
- New Code session or `/resume` → picks re-applied. `/clear` → background gone for that session (known limit).

Look:
- Each backdrop draws; text over it readable in chat, prompt box, sidebar.
- Marks and lines stay thin and sharp in a small and a maximized window (the drawing scales with the window); Ember's glow stays on the bottom edge.
- App light mode → light palette and backdrop.

Untested, record findings in `.claude/rules/desktop-themes.md`: theme after `/branch`; which mode the backdrop follows when app and OS differ.

Saving a file in `hooks/` → hot reload re-applies the saved pick with the new code.

## 3. Errors

- `/ctxtheme-accent` missing from the slash menu → plugin not loaded: check the generated files' timestamps, path escaping, and app version (step 1).
- Theme set but not drawn → reply `…nothing shows it here yet: <reason>`; debug log `<color>-<background>: not drawn: <reason>`.
- Command threw → `ctxline themes could not switch the color. Try again.` (or `the background`)
- Not saved → `It couldn’t be saved, so new sessions won’t keep it.`
- Whole theme silently dropped → a `Desktop won't paint` palette problem; run `claude plugin test ./plugins/ctxline-desktop-themes`.
- Backdrop blank or the app's own → scene id not `<color>-<background>`, or surface not `desktop`/`mobile`.

## 4. Revert

First, in a Code session: `/ctxtheme-accent off`. Skipped → app keeps the theme's colors after the plugin is gone (issue #75).

Then step 3 of `.claude/skills/local-claudedesktop-test/SKILL.md`, same `<plugin>`.
