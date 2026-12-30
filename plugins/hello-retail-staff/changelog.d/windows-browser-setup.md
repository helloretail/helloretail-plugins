### Fixed

- `browser-login`: the Windows setup script runs again in Windows PowerShell 5.1, and no longer
  stops when a running Playwright server is using its copy of Node.
- `browser-login`: when the login window has no network, the message shows a command that works.
- `browser-login`: the Windows guide no longer says that Claude in Chrome does not exist there.

### Changed

- `browser-login`: the Windows setup creates the "HR Browser Login" desktop shortcut only when you
  ask for it (`-DesktopShortcut`).
