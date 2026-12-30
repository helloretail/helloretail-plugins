# Native Windows

## What is different

- The bash scripts in `scripts/` do not run natively. `scripts/setup-hr-browsers.ps1` replaces
  `setup-hr-browsers`; it installs the same layout under `%USERPROFILE%` (`.hr-node`, `.hr-pw`,
  `.hr-playwright-profile`, `.hr-auth.json`) and runs the same `hr-auth.cjs` for the login
  window and the session capture.
- **Claude runs the PowerShell script inline** through its shell tool, with a long timeout
  (the login is human-speed). On native Windows a headed Chrome started this way opens
  visibly on the operator's desktop, with network — the macOS caveat about sandboxed shells
  does not apply. Prompts (Chrome/Git install offers) self-skip when input is redirected, so a
  Claude-driven run never hangs.

  ```powershell
  powershell -ExecutionPolicy Bypass -File "<skill-base-dir>\scripts\setup-hr-browsers.ps1"
  ```

- The plugin's `.mcp.json` launches `${USERPROFILE}/.hr-node/bin/node` with forward slashes.
  Windows resolves that to `node.exe`, which the script copies into place when it is missing or
  older than Node 18. If the twelve
  `playwright*` servers still show as failed after a restart, re-run with `-RegisterServers`:
  it registers user-scope copies with absolute Windows paths (via the `claude` CLI when on
  PATH, otherwise by editing `~\.claude.json` directly with a backup at
  `.claude.json.hr-backup`). Never use `cmd /c npx` — it is unreliable for MCP stdio.
- Headed browsers are forced through `--config %USERPROFILE%\.hr-pw\hr-mcp-config.json`;
  Windows was observed launching headless without it.
- Claude in Chrome works on Windows too. It drives the operator's own Chrome and needs none of
  this setup; this script is only for the `playwright*` servers. Which of the two to use is in
  `${CLAUDE_PLUGIN_ROOT}/docs/browser-login.md`.

## Prerequisites the script cannot handle

- **Google Chrome** — offered via winget if missing (asks first).
- **Git** — not used by the script, but Claude Code needs it to fetch GitHub-hosted plugin
  marketplaces and for its Bash tool. Offered via winget; on a fresh machine run
  `winget install -e --id Git.Git` before adding the marketplace.
- **Node** — never needed beforehand; a portable copy goes to `%USERPROFILE%\.hr-node`.

No admin rights are needed for any of the `%USERPROFILE%\.hr-*` installs.

## Refreshing the login without a terminal

Normally Claude re-runs the script when the login has expired. An operator who wants to do it
without Claude or a terminal can ask for a desktop shortcut: run the script once with
`-DesktopShortcut`. Do not create it unasked. Double-clicking `HR Browser Login.cmd` then opens the
login window and saves the session. A plugin update can move the script and break the shortcut;
running with `-DesktopShortcut` again repairs it.

## Acceptance checks

1. After the restart, the `playwright*` servers connect and expose tools.
2. `browser_navigate` on `playwright` to a customer storefront opens a **visible** Chrome window.
3. `window.ADDWISH_PARTNER_NS.shopState.user` on that page is non-null.
4. A second Claude Code session drives its own visible browser at the same time with no
   profile-lock error.
