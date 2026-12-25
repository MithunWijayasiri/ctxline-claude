// The three installers against the same cases. Each runs for real in a throwaway home; the shell
// ones get a fake download, so the working tree is what installs and nothing touches the network.

const test = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const HOOK = path.join(ROOT, 'statusline.js');
const IS_WINDOWS = process.platform === 'win32';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sl-install-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

const fakeBin = path.join(tmp, 'bin');
fs.mkdirSync(fakeBin);
// install.sh calls: curl -fsSL <url> -o <dest>
fs.writeFileSync(path.join(fakeBin, 'curl'), '#!/bin/sh\ncp "$FAKE_DOWNLOAD" "$4"\n', { mode: 0o755 });

const PS_COMMAND = [
  'function Invoke-WebRequest { param($Uri, $OutFile, [switch]$UseBasicParsing) Copy-Item $env:FAKE_DOWNLOAD $OutFile }',
  `& '${path.join(ROOT, 'install.ps1').replaceAll("'", "''")}'`,
  'exit $LASTEXITCODE',
].join('; ');

const INSTALLERS = [
  { name: 'bin/install.js', cmd: process.execPath, args: [path.join(ROOT, 'bin', 'install.js')] },
  // On Windows `bash` may be WSL, which has a home of its own.
  { name: 'install.sh', cmd: 'bash', args: [path.join(ROOT, 'install.sh')], skip: IS_WINDOWS },
  // powershell, not pwsh: Windows PowerShell 5.1 is the oldest version it must run on.
  {
    name: 'install.ps1',
    cmd: 'powershell',
    args: ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', PS_COMMAND],
    skip: !IS_WINDOWS,
  },
];

// Runs an installer with `settings` (raw text, null for no file) already in place.
function install({ cmd, args }, settings, { hasClaudeDir = true } = {}) {
  const home = fs.mkdtempSync(path.join(tmp, 'home '));
  const claudeDir = path.join(home, '.claude');
  const settingsFile = path.join(claudeDir, 'settings.json');
  if (hasClaudeDir) fs.mkdirSync(claudeDir);
  if (settings !== null) fs.writeFileSync(settingsFile, settings);
  const res = spawnSync(cmd, args, {
    encoding: 'utf8',
    timeout: 30000,
    env: {
      ...process.env,
      HOME: home,
      USERPROFILE: home,
      FAKE_DOWNLOAD: HOOK,
      PATH: fakeBin + path.delimiter + process.env.PATH,
    },
  });
  const read = () => fs.readFileSync(settingsFile, 'utf8');
  return {
    claudeDir,
    status: res.status,
    output: `${res.error || ''}${res.stdout}${res.stderr}`,
    read,
    settings: () => JSON.parse(read()),
  };
}

function assertInstalled(run) {
  assert.strictEqual(run.status, 0, run.output);
  const hook = path.join(run.claudeDir, 'hooks', 'statusline.js');
  assert.strictEqual(fs.readFileSync(hook, 'utf8'), fs.readFileSync(HOOK, 'utf8'));
  // Quoted: the temp home has a space in it.
  assert.deepStrictEqual(run.settings().statusLine, {
    type: 'command',
    command: `node "${hook.replace(/\\/g, '/')}"`,
  });
}

for (const installer of INSTALLERS) {
  const { name, skip } = installer;

  test(`${name}: no settings.json`, { skip }, () => {
    assertInstalled(install(installer, null));
  });

  test(`${name}: empty settings.json`, { skip }, () => {
    assertInstalled(install(installer, ''));
  });

  test(`${name}: keeps other settings, replaces ours, backs the file up`, { skip }, () => {
    // BOM, and non-ASCII that Windows PowerShell 5.1 would garble with its default encoding.
    const before =
      '\uFEFF' +
      JSON.stringify({
        model: 'opus',
        env: { NAME: 'Zoë ⎇' },
        permissions: { allow: ['Bash(ls)'] },
        statusLine: { type: 'command', command: 'old' },
        subagentStatusLine: { type: 'command', command: 'node ~/.claude/hooks/statusline.js subagent' },
      });
    const run = install(installer, before);
    assertInstalled(run);
    const settings = run.settings();
    delete settings.statusLine;
    assert.deepStrictEqual(settings, {
      model: 'opus',
      env: { NAME: 'Zoë ⎇' },
      permissions: { allow: ['Bash(ls)'] },
    });
    const backup = fs.readdirSync(run.claudeDir).find((f) => f.startsWith('settings.json.backup.'));
    assert.strictEqual(fs.readFileSync(path.join(run.claudeDir, backup), 'utf8'), before);
  });

  test(`${name}: keeps a subagentStatusLine that is not ours`, { skip }, () => {
    const subagentStatusLine = { type: 'command', command: 'node ~/other/rows.js' };
    const run = install(installer, JSON.stringify({ subagentStatusLine }));
    assertInstalled(run);
    assert.deepStrictEqual(run.settings().subagentStatusLine, subagentStatusLine);
  });

  for (const broken of ['{ "model": ', 'null', '[{}]', '"text"']) {
    test(`${name}: aborts on settings.json holding ${broken}, file untouched`, { skip }, () => {
      const run = install(installer, broken);
      assert.strictEqual(run.status, 1, run.output);
      assert.strictEqual(run.read(), broken);
    });
  }

  test(`${name}: stops when Claude Code is not installed`, { skip }, () => {
    const run = install(installer, null, { hasClaudeDir: false });
    assert.strictEqual(run.status, 1, run.output);
    assert.strictEqual(fs.existsSync(run.claudeDir), false);
  });
}
