# Claude Code Enhanced Statusline - Windows PowerShell Installation Script

$ErrorActionPreference = "Stop"

$HOOKS_DIR = "$env:USERPROFILE\.claude\hooks"
$SETTINGS_FILE = "$env:USERPROFILE\.claude\settings.json"
$REPO_URL = "https://raw.githubusercontent.com/MithunWijayasiri/ctxline-claude/main"

Write-Host "█ " -ForegroundColor DarkYellow -NoNewline
Write-Host "█ " -ForegroundColor DarkGray -NoNewline
Write-Host "ctxline" -ForegroundColor Cyan -NoNewline
Write-Host " · statusline for Claude Code" -ForegroundColor DarkGray
Write-Host ""

# Check if Claude Code is installed
if (-not (Test-Path "$env:USERPROFILE\.claude")) {
    Write-Host "Error: Claude Code not found!" -ForegroundColor Red
    Write-Host "Please install Claude Code first: https://github.com/anthropics/claude-code"
    exit 1
}

# Create hooks directory if it doesn't exist
New-Item -ItemType Directory -Force -Path $HOOKS_DIR | Out-Null

$SCRIPT_NAME = "statusline.js"

# Download the script
Write-Host ""
Write-Host "Downloading statusline..." -ForegroundColor Yellow

try {
    $url = "$REPO_URL/$SCRIPT_NAME"
    $output = "$HOOKS_DIR\$SCRIPT_NAME"
    Invoke-WebRequest -Uri $url -OutFile $output -UseBasicParsing
    Write-Host "✓ Downloaded and installed $SCRIPT_NAME" -ForegroundColor Green
} catch {
    Write-Host "Error downloading script: $_" -ForegroundColor Red
    exit 1
}

# Update settings.json
Write-Host ""
Write-Host "Updating Claude Code settings..." -ForegroundColor Yellow

# Backup existing settings
if (Test-Path $SETTINGS_FILE) {
    $timestamp = Get-Date -Format "yyyyMMddHHmmss"
    Copy-Item $SETTINGS_FILE "$SETTINGS_FILE.backup.$timestamp"
    Write-Host "✓ Backed up existing settings" -ForegroundColor Green
}

# Read or create settings. No -AsHashtable: Windows PowerShell 5.1 doesn't have it.
# ReadAllText/WriteAllText: 5.1's Get-Content/Set-Content default to ANSI, not UTF-8.
$settings = [PSCustomObject]@{}
if (Test-Path $SETTINGS_FILE) {
    try {
        $raw = [System.IO.File]::ReadAllText($SETTINGS_FILE).Trim()
        # Checked on the text: PowerShell 7 unwraps a one-item array while piping.
        if ($raw -and -not $raw.StartsWith('{')) { throw 'not an object' }
        $parsed = $raw | ConvertFrom-Json
    } catch {
        Write-Host "Error: $SETTINGS_FILE is not a valid JSON object, left unchanged. Fix it and run again." -ForegroundColor Red
        exit 1
    }
    if ($parsed) { $settings = $parsed }
}

# Update statusLine settings (use forward slashes for cross-platform compatibility)
$commandPath = "$HOOKS_DIR\$SCRIPT_NAME" -replace '\\', '/'
$settings | Add-Member -Force -NotePropertyName statusLine -NotePropertyValue @{
    type = "command"
    command = "node `"$commandPath`""
}
# Claude Code warns while the deprecated subagentStatusLine is set. Remove ours, keep anyone else's.
if ("$($settings.subagentStatusLine.command)" -replace '\\', '/' -like '*/.claude/hooks/statusline.js*') {
    $settings.PSObject.Properties.Remove('subagentStatusLine')
}

# Write back to file
[System.IO.File]::WriteAllText($SETTINGS_FILE, ($settings | ConvertTo-Json -Depth 100))
Write-Host "✓ Updated settings.json" -ForegroundColor Green

# Success message
Write-Host ""
Write-Host "✓ ctxline installed" -ForegroundColor Green
Write-Host ""
Write-Host "Subagent rows are a plugin now. To add them, run in Claude Code (v2.1.326+):"
Write-Host "  /plugin marketplace add MithunWijayasiri/ctxline-claude"
Write-Host "  /plugin install ctxline-agents@ctxline"
Write-Host ""
Write-Host "Restart Claude Code or start a new session."
Write-Host ""
Write-Host "To uninstall:"
Write-Host "  - Remove ~/.claude/hooks/$SCRIPT_NAME"
Write-Host "  - Remove the 'statusLine' section from ~/.claude/settings.json"
Write-Host ""
Write-Host "For help, visit: https://github.com/MithunWijayasiri/ctxline-claude"
Write-Host ""
