---
name: release-notes
description: Bump the version, push the chore commit, draft the release title and notes, then apply them to the GitHub release. Invoke manually with a version, e.g. /release-notes 1.7.6.
disable-model-invocation: true
---

# Release notes

User triggers the `Release` workflow themselves (publishes npm, creates the GitHub release with Downloads + auto-generated notes). This skill: bump + push before, draft notes meanwhile, rewrite title/notes after.

## 1. Preflight

`git fetch --tags origin` first (the workflow creates tags on GitHub). `vPREV` = latest tag before `vX.Y.Z` in `git tag --sort=-v:refname`.

`git ls-remote --tags origin vX.Y.Z` prints a ref → already published: go to step 3. Otherwise:

- Version must be semver, greater than latest tag. Gap (e.g. 1.7.2 → 1.7.5) → ask before continuing.
- Branch `main`, no tracked changes, in sync with `origin/main`. Untracked files are fine. Otherwise stop and report.

## 2. Bump, commit, push

Invoking the skill with a version is approval to commit and push `main` — no further ask.

1. `package.json` `version` → `X.Y.Z`.
2. `statusline.js` `VERSION` → `'X.Y.Z'`. Both must match (test-enforced; workflow fails otherwise).
3. Commit `chore: bump version to X.Y.Z` (single line, via `git commit -F -` heredoc), `git push origin main`.

Never bump plugin versions here. `plugins/ctxline-agents/`, `plugins/ctxline-desktop/` or `plugins/ctxline-desktop-themes/` changed since the last tag but its `.claude-plugin/plugin.json` `version` didn't → tell the user before they trigger the workflow (marketplace users only get changes on bump).

## 3. Draft notes in chat

Gather commits + merged PR titles via `git-bot`: `vPREV..HEAD` (already published → `vPREV..vX.Y.Z`). Reply with title + body in one block, then stop.

**Title:** `vX.Y.Z (Short label)` — 2–3 words naming the headline change (`v1.7.2 (Installer feedback)`, `v1.7.5 (Desktop plugin)`).

**Body** (the live release's `### Downloads` goes above it in step 4):

````markdown
## What's Changed

### General
* <release-wide bullet>

### ctxline-claude-code
* <user-facing bullet>

### ctxline-claude-code-agent
* <user-facing bullet>

### ctxline-claude-desktop
* <user-facing bullet>

### ctxline-claude-desktop-themes
* <user-facing bullet>

## New Contributors
<kept verbatim from the live body; omit if absent>

**Full Changelog**: https://github.com/MithunWijayasiri/ctxline-claude/compare/vPREV...vX.Y.Z
````

Rules:
- Bullets: plain words, user-visible effect first, no PR numbers, authors, or `feat(...)` prefixes. Name commands/labels in backticks.
- Bullet addresses a raised issue → end it with `#<issue>`; take the number from the merged PR's `closingIssuesReferences` or its linked issue, never guess.
- Drop internal-only changes (skills, tests, CI tweaks) unless users see them (new release assets, npm page, installer output).
- Split by what changed: `statusline.js`, installers, npm package/readme → `ctxline-claude-code`; `plugins/ctxline-agents/` → `ctxline-claude-code-agent`; `plugins/ctxline-desktop/` → `ctxline-claude-desktop`; `plugins/ctxline-desktop-themes/` → `ctxline-claude-desktop-themes`. Project sections hold only that project's changes. Nothing changed in a project section → single bullet `No changes.`
- Release-wide or repo changes users see, not tied to one project (new release assets, issue forms, marketplace, site) → `### General`, first under `## What's Changed`. None → omit the section (no `No changes.`).
- Statusline output unchanged (no visible diff in `statusline.js`/renders) and `ctxline-claude-code` has other bullets → end them with `Statusline itself is unchanged.` Never add it next to `No changes.`
- First release of a plugin or new install path → its section includes `/plugin marketplace add MithunWijayasiri/ctxline-claude`, then `/plugin install <plugin>@ctxline` (`ctxline-agents`, `ctxline-desktop`, `ctxline-desktop-themes`).

## 4. Apply to the release

Wait for the user to say the release is made (already published → their OK on the draft).

1. `gh release view vX.Y.Z` — must exist; else stop and say so.
2. Read the live body. Keep `### Downloads` and `## New Contributors` (if present) verbatim from it (generated from the actual run); replace everything else from `## What's Changed` down with the drafted subsections, then `## New Contributors`, then Full Changelog.
3. `gh release edit vX.Y.Z --title "<title>" --notes-file -` (heredoc).
4. Re-read the body once; report the release URL.
