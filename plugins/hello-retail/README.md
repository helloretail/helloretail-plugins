# hello-retail

Hello Retail for AI agents. It is for Hello Retail customers — and the developers or agencies
working on their shop. Hello Retail's own team uses the
[`hello-retail-staff`](https://github.com/helloretail/helloretail-plugins/tree/main/plugins/hello-retail-staff) plugin, built from the same
source with the staff-only skills added: install one of the two, never both. One plugin with three things in it:

- **Skills** that build and QA Hello Retail Search, Recommendations, Pages, newsletter and
  triggered-email designs, and set up product feeds — all through the `hello-retail` MCP, all as
  **REVIEW drafts**. Nothing here publishes to a live site; publishing stays a person's step in
  the My Hello Retail dashboard.
- **The knowledge base** (`docs/wiki/`) — how the platform works, per-platform install nuance,
  base templates, code cheat-sheets, translations, glossary — and a knowledge skill that answers
  questions from it with citations.
- **The configuration the skills need**: the `hello-retail` MCP server (OAuth on first use).
  The plugin starts no local server, runs no hooks and installs nothing; storefront checks run in
  your own Chrome through the Claude in Chrome extension.

## Install

```
/plugin marketplace add helloretail/helloretail-plugins
/plugin install hello-retail@helloretail
```

Then run `/mcp` once to authorize `hello-retail`. Storefront checks need a browser: install the
Claude in Chrome extension, connect it to Claude (`/chrome` in Claude Code), and be logged in to
[my.helloretail.com](https://my.helloretail.com) in that Chrome — draft designs only render for
a logged-in browser. Details in [`docs/browser-login.md`](docs/browser-login.md).

## Example prompts

Say what you want in your own words. Each of these starts the matching skill:

- "QA the search on example-shop.com. The website UUID is `<website-uuid>`."
- "Build the Recommendations slider for example-shop.com so its tiles match the shop's own
  category-page tiles, and save it as a draft."
- "Set up a product feed from `https://example-shop.com/feed.xml` for website `<website-uuid>`."
- "Make a newsletter product tile that matches the product cards on
  `https://example-shop.com/collections/all`."
- "Which product fields does Hello Retail Search need, and how do filters use them?"

## Skills

You don't need the skill names. Describe the job in your own words — "QA the search on
example-shop.com", "build a newsletter tile for this category page", "set up a feed from this
URL" — and the matching skill fires from its description. The names are for `/hello-retail:<skill>`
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
| `search-qa` · `recom-qa` · `pages-qa` | Full pre-handoff QA of one feature: a rendered pass on the storefront plus a code pass on the design, walked against the master checklists, with screenshots for every FAIL. |
| `retailmedia-qa` | Pre-handoff QA of Retail Media banners: a code pass on every banner-hosting Search / Recom / Pages design (isBanner branch, `hr-b-image`, banner size, placeholder) plus a rendered pass on desktop, tablet and mobile (placement incl. 404 and sidecart, one box per page by load order, image size, link, crop, tile fit), mapped to the card's banner checklists. Read-only. |
| `api-qa` | Pre-handoff QA of an API-based Search, Recommendations or Pages integration: switches on the API log (after asking), does each action on the site, verifies every request in the log (`trackingUserId`, click / cart / conversion tracking, consolidated recom requests, context, keys per domain), reads real traffic, analytics and feeds, and switches the log off. Read-only. |
| `newsletter-qa` | QA of a Newsletter Content tile (through the real renderer) and Triggered Email designs (local Liquid harness). Read-only. |
| `qa-checklists` | The master QA catalogue by feature (Setup & Data, Product Tile, Recommendations, Search, Pages, Retail Media, Newsletter) and the shared QA procedure the per-feature skills run on. |
| `hello-retail-knowledge` | Answers any Hello Retail question from `docs/wiki/`, citing the page. |
| `plugin-feedback` | Sends the plugin team a gap report (customer, goal, what failed, suggested MCP or skill fix) when a tool fails or a step has no tool or skill. Offered automatically at the end of such a task, once per session; asks one question, then sends it with the hello-retail MCP's `feedback_send` tool (no browser, no shell). |

Migrating a legacy feed, the customer hand-off document, support-ticket debugging and the
branded analytics report are Hello Retail staff work: those skills are in `hello-retail-staff`
only, and so are the Playwright browser servers with their `browser-login` setup skill.

Every skill states what it needs before it starts (usually a storefront URL and a `website-uuid`)
and asks for anything missing rather than guessing.

## What you need

| | Required for |
|---|---|
| The `hello-retail` MCP, authorized via `/mcp` | Everything that reads or writes a design or feed |
| Google Chrome with the Claude in Chrome extension, logged in to Hello Retail | Storefront surveys, draft previews, the rendered QA passes; see [`docs/browser-login.md`](docs/browser-login.md) |
| Node.js 18 or newer, already on the machine | `tile-extractor` and `search-developer` run small bundled scripts with it. The plugin never installs it |
| Ruby | Only `newsletter-qa`'s Triggered Email render harness |

## What the plugin runs, sends and fetches

Nothing runs in the background: the plugin has no hooks, starts no local server, installs
nothing and has no telemetry of its own. Everything below happens inside a skill, as tool calls
you see in the session.

**The `hello-retail` MCP server** — `https://core.helloretail.com/mcp`, Hello Retail's own
service, authorized with OAuth as your Hello Retail user.

- Reads the configuration, designs, feeds, product data, logs and analytics of the websites
  your user can access.
- Writes designs and configuration as **REVIEW drafts** and feeds as **INACTIVE**. It never
  publishes.
- `api-qa` switches the website's API log on, after asking, and off again when it is done.
- `plugin-feedback` sends a short gap report to the Hello Retail plugin team, after asking once.
  The report names the skill, the goal, the error and a suggested fix; the server adds the
  signed-in user's name and email and the website's domain and UUID. It never carries
  passwords, tokens, cookies, API keys or shopper personal data.
- Hello Retail processes these requests as it does any other use of your account; see the
  privacy policy below.

**Your browser** — Claude in Chrome, in your own Chrome with its logged-in session.

- Opens the storefront you name and uses it as a shopper would: searches, clicks, add to cart.
  It does not place an order.
- Runs JavaScript in the storefront page to read the DOM, computed styles and tracking requests,
  and takes screenshots.
- Opens the root of my.helloretail.com once, as a login check. It does not automate the dashboard.

**Commands on your machine.**

- `node` runs three bundled scripts (`bind-tile.mjs`, `splice-tile.mjs`,
  `js-string-literals.mjs`). They read and write files in your working directory, make no
  network request and have no dependencies.
- `ruby`, with the `liquid` gem, runs `render_te.rb` to preview a Triggered Email locally
  (`newsletter-qa` only).
- `curl` fetches the raw HTML of the storefront being checked.
- The other bundled `.js` files run inside the storefront page, not on your machine. Eight of
  them are Playwright code files; this plugin ships no Playwright server, so with Claude in
  Chrome those checks are done by hand.

**Other services.** `search-developer` may search the web for a generic CSS or JavaScript
mechanism, never with customer data. `recom-qa` may translate interface copy (a button label, a
headline) with DeepL as a last resort, and flags every such string in its report.

**Files it writes.** Reports and screenshots go to `QA/`, generated files to `output/`, both in
your working directory. They hold customer-identifiable data: keep them out of version control.

## Privacy, terms and support

- Privacy policy: <https://helloretail.com/en/privacy-policy/>
- Terms and conditions: <https://helloretail.com/en/terms-conditions-20260930/>
- Support: <support@helloretail.com> · help center at <https://support.helloretail.com>
- API and integration documentation: <https://developer.helloretail.com>

## Three rules the skills follow

1. **The external-integration rule** — a new write path to an external system needs sign-off
   from the D&TS lead before it is built. Reads are low-risk.
2. **The no-customer-data rule** — customer names, storefront domains, UUIDs, SKUs, prices,
   screenshots and QA reports never enter this repository. Skills write per-customer output to
   `QA/` and `output/` in your working directory; keep those folders out of version control.
3. **The no-dashboard-automation rule** — no browser automation against my.helloretail.com, not
   the Supervisor UI and not the customer dashboard. Everything dashboard-side goes through the
   `hello-retail` MCP. This plugin ships no hook, so the rule in the skills is the guard. The
   single exception is the read-only login probe of the root URL.

## Layout

```
.claude-plugin/plugin.json   name, semver version, description
.mcp.json                    hello-retail (HTTP) — the only server; the browser is Claude in Chrome
README.md  CHANGELOG.md  changelog.d/
LICENSE                      PolyForm Shield 1.0.0 — the same file as at the repository root
skills/<skill>/SKILL.md      generated — + references/ scripts/; paths into the wiki are ${CLAUDE_PLUGIN_ROOT}/docs/wiki/…
docs/wiki/                   generated — the knowledge base
docs/browser-login.md        generated — browser backends and the login check
GENERATED.txt                says the same, for anyone who opens the folder first
```

`skills/` and `docs/` are **generated**: their source is `knowledge/` at the root of
the repository, shared with the `hello-retail-staff` plugin. Edit there, run `npm run sync`, commit both —
CI fails when a generated folder differs from its source. The rest of this folder is edited in
place. The skill playbook is
[`knowledge/AUTHORING.md`](https://github.com/helloretail/helloretail-plugins/blob/main/knowledge/AUTHORING.md);
see the repo
[CONTRIBUTING.md](https://github.com/helloretail/helloretail-plugins/blob/main/CONTRIBUTING.md)
for versioning and release notes.

## License

[PolyForm Shield License 1.0.0](LICENSE). In short: any purpose is permitted except providing a
product that competes with the plugin, or with a product Hello Retail provides using the plugin.
The license text is what counts, not this summary.

The Hello Retail name and logo are trademarks of Hello Retail ApS and are not covered by the
license.
