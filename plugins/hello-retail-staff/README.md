# hello-retail-staff

Hello Retail for AI agents, for **Hello Retail's own team**. It carries everything in the
[`hello-retail`](../hello-retail/) plugin, built from the same source, plus the skills only
staff can run, and keeps the Playwright browser servers for parallel and mobile storefront
checks.
Customers and their developers install `hello-retail`.

**Install one of the two, never both.** With both enabled every skill loads twice and the
`hello-retail` MCP server is registered twice. Moving over from `hello-retail`: uninstall it,
install this one, and update any permission rule or allowlist that names the old tools — skills
are now `/hello-retail-staff:<skill>` and the browser tools
`mcp__plugin_hello-retail-staff_playwright…`. The saved login and the Playwright install under
`~/.hr-*` are shared, so nothing has to be set up again.

One plugin with three things in it:

- **Skills** that build and QA Hello Retail Search, Recommendations, Pages, newsletter and
  triggered-email designs, and set up product feeds — all through the `hello-retail` MCP, all as
  **REVIEW drafts**. Nothing here publishes to a live site; publishing stays a person's step in
  the My Hello Retail dashboard.
- **The knowledge base** (`docs/wiki/`) — how the platform works, per-platform install nuance,
  base templates, code cheat-sheets, translations, glossary — and a knowledge skill that answers
  questions from it with citations.
- **The configuration the skills need**: the `hello-retail` MCP server (OAuth on first use), a
  fleet of Playwright browser servers for storefront checks — `playwright`, ten parallel
  workers and the shared login profile, all sharing one saved Hello Retail login — and a hook
  that blocks browser automation against the Hello Retail dashboard.

## Install

```
/plugin marketplace add helloretail/helloretail-plugins
/plugin install hello-retail-staff@helloretail
```

Then run `/mcp` once to authorize `hello-retail`. Storefront checks need a logged-in browser:
say "set up the Playwright browsers" (the `browser-login` skill) once per machine — it installs
Node.js and Playwright under `~/.hr-*` with no admin rights and saves your Hello Retail login
for every session. Until then the `playwright*` servers show as failed in `/mcp`. Details in
[`docs/browser-login.md`](docs/browser-login.md).

## Skills

You don't need the skill names. Describe the job in your own words — "QA the search on
example-shop.com", "build a newsletter tile for this category page", "set up a feed from this
URL" — and the matching skill fires from its description. The names are for `/hello-retail-staff:<skill>`
if you want to be explicit.

| Skill | What it does |
|---|---|
| `search-developer` | Builds the Search design (overlay or embedded, desktop and mobile): reads the live design, generates the shell, drops in the product tile, shows a diff, pushes a REVIEW draft. Also applies layout options to an existing design. |
| `recom-developer` | Builds the Recommendations design — the swiper slider around the product tile — with add-to-cart wiring and breakpoints; REVIEW draft. |
| `pages-developer` | Builds and edits Pages designs (category/brand pages), including filters and sorting; draft only. |
| `newsletter-developer` | Builds a Newsletter Content product tile — the Liquid Hello Retail renders server-side into an image per product — matching the storefront tile. |
| `triggered-email-developer` | Builds Triggered Email designs (base shell, abandoned cart, price drop, back in stock, post conversion) as inbox-hardened HTML. |
| `tile-extractor` | Surveys a live category page and converts the storefront product card into a Hello Retail Liquid tile. Invoked by the builders above. |
| `feed-setup` | Creates a V2 product feed from a feed URL: schema inspection, field mapping, transformation code, created INACTIVE. |
| `feed-migration` | Ports a legacy V1 crawler spec to a V2 feed, preserving the business logic. |
| `shopify-legacy-to-v2` | Moves a feed off the legacy Shopify feed helper to the V2 helper while storing the same product data. |
| `search-qa` · `recom-qa` · `pages-qa` | Full pre-handoff QA of one feature: a rendered pass on the storefront plus a code pass on the design, walked against the master checklists, with screenshots for every FAIL. |
| `retailmedia-qa` | Pre-handoff QA of Retail Media banners: a code pass on every banner-hosting Search / Recom / Pages design (isBanner branch, `hr-b-image`, banner size, placeholder) plus a rendered pass on desktop, tablet and mobile (placement incl. 404 and sidecart, one box per page by load order, image size, link, crop, tile fit), mapped to the card's banner checklists. Read-only. |
| `api-qa` | Pre-handoff QA of an API-based Search, Recommendations or Pages integration: switches on the API log (after asking), does each action on the site, verifies every request in the log (`trackingUserId`, click / cart / conversion tracking, consolidated recom requests, context, keys per domain), reads real traffic, analytics and feeds, and switches the log off. Read-only. |
| `newsletter-qa` | QA of a Newsletter Content tile (through the real renderer) and Triggered Email designs (local Liquid harness). Read-only. |
| `qa-checklists` | The master QA catalogue by feature (Setup & Data, Product Tile, Recommendations, Search, Pages, Retail Media, Newsletter) and the shared QA procedure the per-feature skills run on. |
| `customer-handoff` | Writes or updates the customer's living hand-off document under `output/handoffs/` (local for now; company → website, one file per website): platform and theme, the ClickUp card with project owner / developer / CSM and dates, the stage plan derived from the sold features, onboarding performance for management (per-stage ledger, running snapshot, closing figures), the configuration snapshot per feature, every unique case and its solution, decisions, open items, and anonymised learnings for the wiki. Runs automatically at the end of every developer, feed and QA skill; two modes: record a stage, close the onboarding. Read-only towards ClickUp and the dashboard. |
| `support-debugging` | Triages a pasted support ticket before investigating it: confirms the website and the feature (both arrive unverified), checks the cause against the MCP capability matrix, rules out the known false positives (logged-in reporter, failing feed, content type not enabled), and widens the scope the mail understated. Ends in a hand-back, a request for what's missing, or a draft fix. |
| `customer-analytics-report` | Generates a branded PDF analytics report for a customer — Search, Recommendations, Pages and Product Agent results — from live data. |
| `hello-retail-knowledge` | Answers any Hello Retail question from `docs/wiki/`, citing the page. |
| `browser-login` | Gets the Playwright browsers logged in to Hello Retail: one saved login shared by every worker, so any number of sessions QA in parallel. Runs when a login check fails or on a new machine. |
| `plugin-feedback` | Sends the plugin team a gap report (customer, goal, what failed, suggested MCP or skill fix) when a tool fails or a step has no tool or skill. Offered automatically at the end of such a task, once per session; asks one question, then sends it with the hello-retail MCP's `feedback_send` tool (no browser, no shell). |

`customer-handoff`, `support-debugging`, `feed-migration`, `shopify-legacy-to-v2`,
`customer-analytics-report` and `browser-login` are in this plugin only, and so are the Playwright
servers; `hello-retail` leaves them out and runs its browser steps on Claude in Chrome.

Every skill states what it needs before it starts (usually a storefront URL and a `website-uuid`)
and asks for anything missing rather than guessing.

## What you need

| | Required for |
|---|---|
| The `hello-retail` MCP, authorized via `/mcp` | Everything that reads or writes a design or feed |
| A browser with a Hello Retail login | Storefront surveys, draft previews, the rendered QA passes — the `browser-login` skill sets it up in Claude Code on your own computer (in Claude chat and Cowork it cannot: browser steps use Claude in Chrome there); see [`docs/browser-login.md`](docs/browser-login.md) |
| Google Chrome | The Playwright servers drive the installed Chrome (Node.js and Playwright are installed by `browser-login`) |
| Ruby | Only `newsletter-qa`'s Triggered Email render harness |

## Three rules the skills follow

1. **The external-integration rule** — a new write path to an external system needs sign-off
   from the D&TS lead before it is built. Reads are low-risk.
2. **The no-customer-data rule** — customer names, storefront domains, UUIDs, SKUs, prices,
   screenshots and QA reports never enter this repository. Skills write per-customer output to
   `QA/` and `output/` in your working directory; keep those folders out of version control.
3. **The no-dashboard-automation rule** — no browser automation against my.helloretail.com, not
   the Supervisor UI and not the customer dashboard. Everything dashboard-side goes through the
   `hello-retail` MCP; the bundled hook enforces it. The single exception is the read-only
   login probe of the root URL.

## Layout

```
.claude-plugin/plugin.json   name, semver version, description
.mcp.json                    hello-retail (HTTP) + playwright, playwright-01…10 (isolated, shared login) + playwright-profile
README.md  CHANGELOG.md  changelog.d/
LICENSE                      PolyForm Shield 1.0.0 — the same file as at the repository root
skills/<skill>/SKILL.md      generated — + references/ scripts/; paths into the wiki are ${CLAUDE_PLUGIN_ROOT}/docs/wiki/…
docs/wiki/                   generated — the knowledge base
docs/browser-login.md        generated — browser backends and the login check
hooks/                       generated — dashboard guard, design-field guard, feedback nudge
GENERATED.txt                says the same, for anyone who opens the folder first
```

`skills/`, `docs/` and `hooks/` are **generated**: their source is `knowledge/` at the root of
the repository, shared with the `hello-retail` plugin. Edit there, run `npm run sync`, commit both —
CI fails when a generated folder differs from its source. The rest of this folder is edited in
place. The skill playbook is [`knowledge/AUTHORING.md`](../../knowledge/AUTHORING.md); see the
repo [CONTRIBUTING.md](../../CONTRIBUTING.md) for versioning and release notes.

## License

[PolyForm Shield License 1.0.0](LICENSE). In short: any purpose is permitted except providing a
product that competes with the plugin, or with a product Hello Retail provides using the plugin.
The license text is what counts, not this summary.

The Hello Retail name and logo are trademarks of Hello Retail ApS and are not covered by the
license.
