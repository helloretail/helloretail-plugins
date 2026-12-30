# setup-hr-browsers.ps1 - native-Windows setup for the plugin's Playwright browsers.
#
# Installs a portable Node (%USERPROFILE%\.hr-node) and Playwright + @playwright/mcp
# (%USERPROFILE%\.hr-pw) without admin rights, then opens the Hello Retail login window on
# the shared profile (%USERPROFILE%\.hr-playwright-profile) and saves the session to
# %USERPROFILE%\.hr-auth.json - the same layout the plugin's .mcp.json launches from.
#
# Claude can run this INLINE through its shell tool: on native Windows the headed login window
# opens visibly on the operator's desktop with network. The operator's only manual action is
# the Google SSO login. Prompts self-skip when input is redirected (Claude-driven run).
#
# Keep this file plain ASCII: Windows PowerShell 5.1 misreads long dashes and similar characters
# in a file without a BOM and then cannot run the script. `npm run validate` checks it.
#
#   powershell -ExecutionPolicy Bypass -File setup-hr-browsers.ps1
#   powershell -ExecutionPolicy Bypass -File setup-hr-browsers.ps1 -Update           # reinstall Playwright at the pinned versions
#   powershell -ExecutionPolicy Bypass -File setup-hr-browsers.ps1 -RegisterServers  # see below
#   powershell -ExecutionPolicy Bypass -File setup-hr-browsers.ps1 -DesktopShortcut  # see below
#
# -RegisterServers additionally registers user-scope copies of the twelve playwright servers
# (playwright, playwright-01..10, playwright-profile) with absolute Windows paths. Use it only
# if the plugin's own servers do not connect after a restart - normally the plugin entries,
# which resolve %USERPROFILE% themselves, are all you need.
#
# -DesktopShortcut additionally puts "HR Browser Login.cmd" on the Desktop, which re-runs this
# script to refresh the login without a terminal. Only when the operator asks for it.
param(
  [switch]$Update,
  [switch]$RegisterServers,
  [switch]$DesktopShortcut
)
$ErrorActionPreference = "Stop"

$HrNode    = Join-Path $env:USERPROFILE ".hr-node"
$HrNodeBin = Join-Path $HrNode "bin"
$HrPw      = Join-Path $env:USERPROFILE ".hr-pw"
$Auth      = Join-Path $env:USERPROFILE ".hr-auth.json"
$Profile   = Join-Path $env:USERPROFILE ".hr-playwright-profile"
# Everything downloaded is pinned - keep these in step with hr-browser-lib.sh. The checksum is
# the win-x64 line of https://nodejs.org/dist/<version>/SHASUMS256.txt.
$NodeVersion = "v22.14.0"
$NodeSha256  = "55b639295920b219bb2acbcfa00f90393a2789095b7323f79475c9f34795f217"
$PlaywrightVersion    = "1.61.1"
$PlaywrightMcpVersion = "0.0.78"
$Interactive = -not [Console]::IsInputRedirected
$HarvestJs = Join-Path $PSScriptRoot "hr-auth.cjs"

function Test-UsableNode([string]$exe) {
  # True when $exe exists, runs and is Node 18 or newer.
  if (-not (Test-Path $exe)) { return $false }
  try { return [int]((& $exe -v).TrimStart("v").Split(".")[0]) -ge 18 } catch { return $false }
}

function Ensure-Node {
  # Returns the directory holding node.exe + npm.cmd for installs, and guarantees a STABLE
  # copy at %USERPROFILE%\.hr-node\bin\node.exe - the path the plugin's .mcp.json launches.
  $src = $null
  $existing = Get-Command node -ErrorAction SilentlyContinue
  if ($existing) {
    $major = (& node -v).TrimStart("v").Split(".")[0]
    if ([int]$major -ge 18) { Write-Host "Using existing Node $(node -v)"; $src = Split-Path $existing.Source }
  }
  if (-not $src) {
    $extracted = Join-Path $HrNode "node-$NodeVersion-win-x64"
    if (-not (Test-Path (Join-Path $extracted "node.exe"))) {
      New-Item -ItemType Directory -Force -Path $HrNode | Out-Null
      $zip = Join-Path $HrNode "node.zip"
      Write-Host "Downloading portable Node $NodeVersion (~30 MB)..."
      Invoke-WebRequest "https://nodejs.org/dist/$NodeVersion/node-$NodeVersion-win-x64.zip" -OutFile $zip
      # Checked against the pinned SHA-256 before anything is unpacked.
      $got = (Get-FileHash -Path $zip -Algorithm SHA256).Hash.ToLower()
      if ($got -ne $NodeSha256) {
        Remove-Item $zip
        throw "Node download does not match its pinned checksum - nothing was installed. Re-run; if it happens again, report it."
      }
      Expand-Archive $zip -DestinationPath $HrNode -Force; Remove-Item $zip
    }
    $src = $extracted
  }
  # Running playwright servers hold the stable copy open and Windows then refuses to overwrite it,
  # so a copy that works is left alone.
  $stable = Join-Path $HrNodeBin "node.exe"
  if (-not (Test-UsableNode $stable)) {
    New-Item -ItemType Directory -Force -Path $HrNodeBin | Out-Null
    try { Copy-Item (Join-Path $src "node.exe") $stable -Force }
    catch { throw "Could not write ${stable}: $($_.Exception.Message) If it is in use, close Claude Code and run this script again." }
  }
  return $src
}

function Test-Chrome {
  @(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LocalAppData\Google\Chrome\Application\chrome.exe"
  ) | Where-Object { Test-Path $_ } | Select-Object -First 1
}

function Ensure-Chrome {
  if (Test-Chrome) { return }
  $winget = Get-Command winget -ErrorAction SilentlyContinue
  if ($winget -and $Interactive) {
    $answer = Read-Host "Google Chrome is required but not found. Install it now via winget? [y/N]"
    if ($answer -match "^[Yy]") {
      & winget install -e --id Google.Chrome --accept-source-agreements --accept-package-agreements
      if (Test-Chrome) { Write-Host "Chrome installed."; return }
    }
  }
  throw "Google Chrome not found. Install it (winget install -e --id Google.Chrome, or https://google.com/chrome) and re-run."
}

function Ensure-Git {
  # Not needed by this script, but native-Windows Claude Code uses git to fetch GitHub-hosted
  # plugin marketplaces and for its Bash tool. Non-fatal either way.
  if (Get-Command git -ErrorAction SilentlyContinue) { return }
  $winget = Get-Command winget -ErrorAction SilentlyContinue
  if ($winget -and $Interactive) {
    $answer = Read-Host "Git is not installed (Claude Code uses it for plugin updates and its Bash tool). Install via winget? [y/N]"
    if ($answer -match "^[Yy]") {
      & winget install -e --id Git.Git --accept-source-agreements --accept-package-agreements
      Write-Host "Git installed - open a NEW terminal later for it to be on PATH."
      return
    }
  }
  Write-Host "Note: git is not installed - install later via 'winget install -e --id Git.Git' if plugin updates or the Bash tool fail."
}

$nodeSrc = Ensure-Node
$env:Path = "$nodeSrc;$env:Path"
Ensure-Chrome
Ensure-Git

# Playwright library + @playwright/mcp to %USERPROFILE%\.hr-pw. Browser download skipped -
# the servers drive the installed Google Chrome.
$cliJs = Join-Path $HrPw "node_modules\@playwright\mcp\cli.js"
if ($Update -or -not (Test-Path $cliJs) -or -not (Test-Path (Join-Path $HrPw "node_modules\playwright"))) {
  New-Item -ItemType Directory -Force -Path $HrPw | Out-Null
  $pkgJson = Join-Path $HrPw "package.json"
  if (-not (Test-Path $pkgJson)) {
    # npm init -y rejects the folder name (leading dot) - write the manifest directly.
    '{ "name": "hr-pw-workspace", "private": true }' | Set-Content -Path $pkgJson -Encoding UTF8
  }
  $env:PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD = "1"
  Write-Host "Installing Playwright + @playwright/mcp into ${HrPw}..."
  & npm i --prefix $HrPw --save-exact "playwright@$PlaywrightVersion" "@playwright/mcp@$PlaywrightMcpVersion" | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Playwright install failed - check your network and re-run." }
}
# An existing install at another version is left alone and reported: reinstalling swaps the
# files running playwright servers were started from, so it happens only with -Update.
function Get-PwVersion([string]$name) {
  $pkg = Join-Path $HrPw "node_modules\$name\package.json"
  if (Test-Path $pkg) { return (Get-Content $pkg -Raw | ConvertFrom-Json).version }
  return ""
}
$pwNow = Get-PwVersion "playwright"; $mcpNow = Get-PwVersion "@playwright\mcp"
Write-Host "playwright $pwNow, @playwright/mcp $mcpNow"
if ($pwNow -ne $PlaywrightVersion -or $mcpNow -ne $PlaywrightMcpVersion) {
  Write-Host "Note: this plugin is tested with playwright $PlaywrightVersion and @playwright/mcp $PlaywrightMcpVersion. To switch, close Claude Code and re-run with -Update."
}
$env:HR_PW = $HrPw

# Headed browsers + the 1440x900 desktop viewport, passed to every server via --config.
# Windows was observed launching headless without the explicit launchOption. Rewritten on
# every run so a stale file never pins old settings.
$McpConfig = Join-Path $HrPw "hr-mcp-config.json"
'{ "browser": { "launchOptions": { "headless": false }, "contextOptions": { "viewport": { "width": 1440, "height": 900 } } } }' | Set-Content -Path $McpConfig -Encoding UTF8

# The login window + session capture live in hr-auth.cjs, shared with the macOS/Linux scripts.
$nodeExe = Join-Path $HrNodeBin "node.exe"
& $nodeExe $HarvestJs login
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# --- Optional: user-scope server registration -----------------------------------------------
# The plugin's .mcp.json entries launch %USERPROFILE%\.hr-node\bin\node directly, which is
# expected to work on Windows. If they still show as failed after a restart, re-run with
# -RegisterServers: user-scope entries with absolute Windows paths, same names, same flags.
if ($RegisterServers) {
  $claude = Get-Command claude -ErrorAction SilentlyContinue
  $names = @("playwright") + (1..10 | ForEach-Object { "playwright-{0:d2}" -f $_ })
  function Worker-Args([string]$name) {
    $out = if ($name -eq "playwright") { "QA/screenshots" } else { "QA/screenshots/" + $name.Substring(11) }
    return @($cliJs, "--sandbox", "--isolated", "--save-session", "--viewport-size=1440,900",
             "--config", $McpConfig, "--storage-state", $Auth, "--output-dir", $out)
  }
  $profileArgs = @($cliJs, "--sandbox", "--save-session", "--viewport-size=1440,900",
                   "--config", $McpConfig, "--user-data-dir", $Profile, "--output-dir", "QA/screenshots/profile")
  if ($claude) {
    Write-Host ""
    Write-Host "Registering the playwright servers at user scope via the claude CLI..."
    foreach ($n in $names) { & claude mcp add $n --scope user -- $nodeExe @(Worker-Args $n) }
    & claude mcp add "playwright-profile" --scope user -- $nodeExe @profileArgs
  } else {
    # Desktop/agent-mode users have no `claude` on PATH: edit ~\.claude.json directly, with a
    # backup and a re-parse check.
    Write-Host ""
    Write-Host "'claude' CLI not on PATH - writing the servers into ~\.claude.json (backup kept)..."
    $spec = @{}
    foreach ($n in $names) { $spec[$n] = @(Worker-Args $n) }
    $spec["playwright-profile"] = $profileArgs
    $env:HR_NODE_EXE = $nodeExe
    $env:HR_SERVERS = ($spec | ConvertTo-Json -Compress -Depth 5)
    & $nodeExe -e @'
const fs = require("fs"), os = require("os"), path = require("path");
const p = path.join(os.homedir(), ".claude.json");
let cfg = {};
if (fs.existsSync(p)) { fs.copyFileSync(p, p + ".hr-backup"); cfg = JSON.parse(fs.readFileSync(p, "utf8")); }
cfg.mcpServers = cfg.mcpServers || {};
const servers = JSON.parse(process.env.HR_SERVERS);
for (const [name, args] of Object.entries(servers)) cfg.mcpServers[name] = { type: "stdio", command: process.env.HR_NODE_EXE, args, env: {} };
fs.writeFileSync(p, JSON.stringify(cfg, null, 2));
JSON.parse(fs.readFileSync(p, "utf8"));
console.log("Registered " + Object.keys(servers).length + " servers in " + p + " (backup: .claude.json.hr-backup)");
'@
    if ($LASTEXITCODE -ne 0) {
      Write-Host "Direct registration FAILED - restore ~\.claude.json from .claude.json.hr-backup and register manually with 'claude mcp add'."
      exit 1
    }
  }
}

# --- Optional: Desktop shortcut ------------------------------------------------------------
# A plugin update may move this script; re-run with -DesktopShortcut to point the shortcut at it.
if ($DesktopShortcut) {
  try {
    $launcher = Join-Path ([Environment]::GetFolderPath("Desktop")) "HR Browser Login.cmd"
    @("@echo off",
      "powershell -ExecutionPolicy Bypass -File `"$PSCommandPath`"",
      "pause") -join "`r`n" | Set-Content -Path $launcher -Encoding ASCII
    Write-Host "Desktop shortcut created: $launcher (double-click any time to refresh the Hello Retail login)."
  } catch { Write-Host "Could not create the Desktop shortcut: $($_.Exception.Message)" }
}

Write-Host ""
Write-Host "Done. The playwright servers read $Auth when they open a browser."
Write-Host "  - A Claude Code session that has not opened a browser yet picks it up on its first action."
Write-Host "  - A session whose browser is already open: run browser_close on that server, then continue."
Write-Host "  - Servers that never connected (fresh install): restart Claude Code once, then approve them."
