#!/usr/bin/env bash
# Blocks browser automation against the my.helloretail.com Supervisor and dashboard pages.
#   PreToolUse on the navigate / run-script tools of every browser backend, and on WebFetch.
#   Denies the call when its input names a my.helloretail.com URL under /supervisor/ or
#   /company/. Dashboard reads and writes go through the hello-retail MCP; the only sanctioned
#   my.helloretail.com navigation is the login check's read-only probe of the root URL.
# Reads the hook JSON on stdin; prints hook JSON on stdout only when it denies.
set -euo pipefail

# grep reads the hook JSON straight from stdin. No match is the normal case: allow, print nothing.
if grep -qiE 'my\.helloretail\.com[^"]*(supervisor|company)'; then
  printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"BLOCKED: my.helloretail.com Supervisor/dashboard pages are off-limits to browser automation. Use the hello-retail MCP for all dashboard reads/writes. The only sanctioned my.helloretail.com navigation is the login-preflight probe of the root URL. Reaching for the dashboard usually means the MCP has no tool for this step: tell the operator, give the manual route, and offer the hello-retail-staff:plugin-feedback report."}}'
fi
exit 0
