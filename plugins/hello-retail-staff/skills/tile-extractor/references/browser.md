# Browser backends — Playwright where the plugin ships it, otherwise Claude in Chrome

Read this before any step that touches the live storefront. It is the full text of the browser
policy the `../SKILL.md` BROWSER section summarises.

All live-site inspection goes through a real browser MCP: **Playwright** when your tool list has
`playwright*` browser tools, **Claude in Chrome** when it has none. It is the same in every
skill, so it is written down once:
**`${CLAUDE_PLUGIN_ROOT}/docs/browser-login.md`** → *Backends, in order of preference* (the servers and the login) and *Surveying a
storefront* (the task-to-tool table, the mobile viewport on each backend, never `WebFetch` /
`curl`, the shop's own grid as the reference). Read both before the first navigation.

What this skill adds:

- Playwright's tools are named `mcp__plugin_hello-retail-staff_playwright__browser_*` (workers:
  `mcp__plugin_hello-retail-staff_playwright-NN__browser_*`); Claude in Chrome's are
  `mcp__claude-in-chrome__*`. If the session is logged out, the operator logs in themselves
  (`${CLAUDE_PLUGIN_ROOT}/docs/browser-login.md` → *Login check*) — never type credentials
  yourself.
- Claude in Chrome's `javascript_tool` cuts every string at 1,000 characters and blocks values
  that look like a query string, so a snippet returns an object or an array, never one long
  string — the `collect()` snippet in `survey-snippets.md` does. The measured limits are in
  `${CLAUDE_PLUGIN_ROOT}/docs/browser-login.md` → *Surveying a storefront*.

## When the browser work is done

On Playwright, call `browser_close` on every `playwright*` server the task used, subagent
workers included — also when the task stopped midway. The shared rule, with the caller and login exceptions, is
`${CLAUDE_PLUGIN_ROOT}/docs/browser-login.md` → *Close the browser when the work is done*.
Claude in Chrome is the operator's own browser: never close it — close only the tabs the task
opened.

## When neither browser MCP is connected

Do not fetch the page yourself. Ask the operator to either:

1. **Connect the plugin's browser** — Claude in Chrome: install the extension and run
   `/chrome`; Playwright, where the plugin ships it: its `browser-login` skill
   (`${CLAUDE_PLUGIN_ROOT}/docs/browser-login.md`). Preferred, so the skill can survey every
   tile state itself; or
2. **Paste the raw tile HTML** from a category page (one full product card; ideally a couple of
   variants — a normal tile and a sale / sold-out tile). Then build from the pasted markup.

When working from pasted HTML you cannot survey the live page, so explicitly ask the operator for any
states you can't see (sale, sold-out, badges, ratings, swatches, hover image) — specifically ask
for one tile copied from the **New/New Arrivals** page and one from the **Sale/Offers/Outlet**
page, since those pages carry the label types a single category page hides — and flag in your
response anything you had to assume. Never substitute a WebFetch / curl fetch for either path.

## Off-limits pages

Only ever drive the customer's public storefront — never any my.helloretail.com page:
the Supervisors UI is banned by **the no-dashboard-automation rule**, and the `/company/…` dashboard is
banned by team policy (dashboard data comes via the `hello-retail` MCP; the only sanctioned
my.helloretail.com navigation is the login preflight's read-only root-URL probe).
