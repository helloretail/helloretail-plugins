# Browser login for storefront checks

The rendered passes of the QA skills, the storefront survey in `tile-extractor`, and any draft
preview need a real browser. Draft (REVIEW / INTERNAL_REVIEW) Search, Recommendations and Pages
designs only render on a storefront when that browser is **logged in to
[my.helloretail.com](https://my.helloretail.com)**. Nothing in this plugin handles credentials:
the login is always a person's own action in a browser window.

## Backends, in order of preference

**Use the browser this plugin has. Never install or set up another one.** Which one that is
shows in your own tool list:

1. **Playwright** — tools named `…playwright…__browser_*`. Only the `hello-retail-staff` plugin
   ships these servers, and only Claude Code on the operator's own computer runs them (in Claude
   chat, Cowork or a cloud session: start at 2). `playwright` (the default) and the workers
   `playwright-01` … `playwright-10` run **isolated, headed** Chrome sessions seeded from one
   saved Hello Retail login. Every Claude Code session gets its own browser, so any number of QA
   runs can go in parallel with no profile locks. `playwright-profile` opens the shared
   persistent profile the login is done in; it is single-instance and only for logging in.
   Setting the servers up and logging them in is that plugin's `browser-login` skill.
2. **Claude in Chrome** (`mcp__claude-in-chrome__*`) — drives the operator's own Chrome, where
   the Hello Retail login usually already exists. It is the browser of the `hello-retail`
   plugin, and of the staff plugin when no `playwright*` worker exposes tools. Screenshots there
   are context-only; persist evidence files with the GIF-export recipe in
   `../skills/qa-checklists/SKILL.md` → "Evidence screenshots".
3. **The Claude Code in-app Browser pane** — last resort. It has no Hello Retail login, so
   draft designs will not render and the on-site widget is missing. Record the downgrade in the
   QA report and mark widget-gated checks as SKIPPED unless the operator logs in inside the pane.

**No `playwright*` tools in your tool list** means this plugin does not ship them: use Claude in
Chrome. Do not offer to install Playwright or Node, do not look for a setup skill, and do not
report it as a gap in the plugin.

Where the plugin does ship them, try every live `playwright*` worker before calling Playwright
unavailable: one dark worker does not mean the fleet is down.

## Login check — a precondition, run before any HR-gated browser work

**When:** once per task, as soon as the browser is open and before the first storefront page —
in the QA skills and in the developer skills that open the on-site widget or render a draft
(`search-developer`, `recom-developer`, `pages-developer`). Checking at the start means the
wait comes before the work, not after a draft is pushed. A skill whose browser steps are all on
public pages (`tile-extractor` run on its own, `newsletter-developer`,
`triggered-email-developer`, `newsletter-qa`) does not run it.

1. Navigate to `https://my.helloretail.com/`.
2. Look only at the URL the page ended on. A redirect into `/auth/…` — the sign-in page,
   `/auth/signin` (`signin.html` on older builds) — means **logged out**. Any other
   my.helloretail.com page — the dashboard, or a redirect to `/supervisor/…` (supervisor
   accounts) — means **logged in**. On Claude in Chrome the result of `navigate` can still show
   the root URL, from before the redirect: read the URL again with `tabs_context_mcp` and judge
   that one.
3. **Logged out → the task stops here and waits.** On Claude in Chrome follow *Waiting for the
   login* below. On the Playwright backend run that plugin's `browser-login` skill: it
   diagnoses, refreshes the saved login from the shared profile, or has the operator log in
   themselves in a window they can see. On both: never ask for or type credentials, and never
   put a time limit on the login — the window stays open, untouched, until the operator says
   they are done.
4. Resume the task exactly where it stopped. On the Playwright backend, if a browser was already
   open when the login was refreshed, `browser_close` it first — the next action opens a fresh
   session that loads the new login.
5. Once logged in, leave my.helloretail.com immediately (while logged out the tab stays on the
   sign-in page for the operator). Nothing under `/supervisor/…` or `/company/…` is ever
   read, clicked or screenshotted — those pages are off-limits to automation (where the plugin
   ships hooks — the staff plugin, in Claude Code — one blocks navigation there; everywhere else
   this rule is the only guard), and everything dashboard-side goes through the
   `hello-retail` MCP. On the Playwright backend delete unread the `page-*.yml` snapshot and
   `session-*/` log the probe wrote under the worker's `QA/screenshots/…` folder.

### Waiting for the login

A logged-out browser is not something to work around. The skill stops at that step and waits
for the operator.

1. **Leave the tab on the sign-in page.** The operator can log in right there; any other tab of
   the same Chrome works too.
2. **Ask and wait** — `AskUserQuestion`, header *HR login*: *Logged in — continue* / *Can't log
   in now*; no option marked recommended. The question says that the browser is not logged in
   to my.helloretail.com, that the login is theirs to type, and that the skill is waiting for
   it.
3. **While waiting, do nothing that needs the login**: no widget, no draft preview. Do not put
   another route in its place — markup injected by hand instead of the widget, the in-app
   Browser pane, the LIVE design standing in for the draft — and do not read silence, a
   timeout or a message about something else as "logged in". Steps that need no login and no
   browser (reading the design and the feed through the `hello-retail` MCP) may go on; say
   which ones did.
4. ***Logged in — continue*** → run the probe again (steps 1–2). Still under `/auth/…` → say so
   and ask again; do not continue on the operator's word alone. Logged in → resume at the step
   that stopped (step 4 above).
5. ***Can't log in now*** → the operator has chosen to go on without the login. Nothing is
   skipped silently:
   - **QA skill:** run the pass and record every widget-gated check as **SKIPPED — not logged
     in to Hello Retail**, said at the top of the report (`qa-checklists` Step 3).
   - **Developer skill:** do the steps that need no login — the survey of public pages, the
     build, the diff, the draft write after its `Push` gate. Every step that needed the widget
     or a rendered draft goes into the hand-off as **NOT VERIFIED — not logged in to Hello
     Retail**, with what the operator has to look at before publishing. Never report such a
     draft as verified, and never offer self-QA on it as if it had been seen.

**A widget that is missing, or opens with no Show toggles, is a logged-out browser first.** The
login can expire during a long task. Run the probe again before reading it as "nothing to
enable", "the script is not installed" or "the draft does not exist".

## Draft previews in a fresh browser context

The widget's **Show** toggle for a pending recom draft is kept in **sessionStorage**, not in a
cookie or localStorage: key `hr_recom-<websiteUuid>_show_box_<boxKey>`, value `draft_on`. A
Pages draft uses `ppBusiness_run_page_<configKey>`, value `draft`. Playwright's
`storageState()` does not carry sessionStorage, so a new context opened from it (another
viewport, device emulation) has the login but shows the published version. To see the draft
there, copy the storage state from the logged-in page and seed the keys with `addInitScript`:

```js
const ctx = await page.context().browser().newContext({
  storageState: await page.context().storageState(),
  viewport: { width: 375, height: 667 },
});
await ctx.addInitScript(keys => {
  for (const [k, v] of Object.entries(keys)) sessionStorage.setItem(k, v);
}, { 'hr_recom-<websiteUuid>_show_box_<boxKey>': 'draft_on' });
```

WebKit did not show the draft even with the keys seeded, likely because tracking prevention
blocks the Hello Retail session cookie. An operator checking in Safari can often fix it by
opening `https://<shop>/?hello_retail_login` first.

## First page on each storefront domain

Run the **first-load popup sweep** from `../skills/qa-checklists/SKILL.md`: accept the
cookie/consent banner by clicking its real button (declining or deleting the overlay leaves Hello
Retail blocked and looks like a broken implementation), close newsletter and discount popups
without entering anything, and answer region pickers with the market under work — then check the
URL did not redirect. Prices, lazy images and Hello Retail itself are often consent-gated, so a
banner that was swept away without an answer gives a wrong reading of the page. The `playwright`
server and its workers run isolated sessions, so the sweep is repeated in every new session;
only `playwright-profile` and Claude in Chrome remember the answers.

## Surveying a storefront

**A storefront is read in a real browser, always.** Tiles, prices, sale and stock states,
swatches and add-to-cart forms are rendered by JavaScript that a plain HTTP fetch never runs.

- **Never `WebFetch`, `curl` or any other HTTP client** for a storefront page. They return the
  pre-render skeleton: a tile with blank prices, missing states or the wrong DOM.
- **Backend:** Playwright where the plugin ships it, Claude in Chrome when no `playwright*`
  worker exposes tools (the order above). The same in every skill. A skill that names only the
  Playwright tool for a step means the Claude in Chrome tool in the same row below.

| Task | Playwright | Claude in Chrome |
|---|---|---|
| Load a page | `browser_navigate` | `navigate` |
| Read the rendered DOM | `browser_snapshot` | `get_page_text` / `read_page` |
| Locate elements | `browser_snapshot` / `browser_evaluate` | `find` |
| Run a snippet | `browser_evaluate` | `javascript_tool` (needs the `tabId`; see *Claude in Chrome — measured limits* below) |
| Hover | `browser_hover` | `computer` |
| Real (trusted) click | `browser_click` | `computer` |
| Screenshot to a file | `browser_take_screenshot` | `computer` `screenshot` / `zoom` when the result names the saved file, else the GIF-export recipe — `../skills/qa-checklists/SKILL.md` → "Evidence screenshots" |
| Network requests | `browser_network_requests` | `read_network_requests` — call it once **before** the action |
| Console messages | `browser_console_messages` | `read_console_messages` — call it once **before** the action |
| Press a key | `browser_press_key` | `computer` (key) |
| Drag | `browser_drag` | `computer` (left_click_drag) |
| Mouse wheel | `page.mouse.wheel` in a code file | `computer` (scroll) |
| Desktop or tablet width | `browser_resize` | `resize_window`, then read `window.innerWidth` back |
| Mobile viewport | `browser_resize` to a real mobile size | ask the operator to open the device **Emulator**; `resize_window` stops at about 500 px |
| Run a `scripts/*.js` code file | `browser_run_code_unsafe` | not possible — see *Code files* below |

**Claude in Chrome — measured limits** (live runs, 2026-12: a Shopify demo store, and a full
`search-qa` run on a PrestaShop test shop with Hello Retail on it). Clicks, hovers,
key presses, wheel scrolls and drags sent with the `computer` tool are real, trusted input. What
differs from Playwright:

- **`javascript_tool` cuts every string at 1,000 characters** and marks the cut `[TRUNCATED]`.
  Return an object or an array, never `JSON.stringify(...)` or one long string: a list of 39
  tile nodes comes back whole as an array and is cut after 12 as a JSON string.
- **`javascript_tool` replaces a value with `[BLOCKED: Cookie/query string data]`** when it
  looks like a query string or cookie — an image `src` with `?v=…`, and sometimes a slice of
  raw HTML. A plain path or URL without a query passes. Tokenise URL attributes before
  returning markup (`tile-extractor`'s `collect()` does), and never read a blocked value as
  "the attribute is empty". The same happens to `location.search` and to a URL with a query:
  read the page URL from the tab line that every tool result ends with.
- **Price text can come back as `[BLOCKED: JWT token]`.** Text with three dot-separated parts
  looks like a token to the tool — `kr.44.88 kr.35.90`, an old and a new price read as one
  string. Read each price element on its own and replace the dots before returning
  (`text.split(".").join("·")`), then put them back when you compare.
- **Network and console tracking start at the first `read_network_requests` /
  `read_console_messages` call.** Call each once before the click you want to observe, and
  reload the page to see what it requests while loading. A request is listed with its URL,
  method and status — not its payload.
- **`resize_window` goes down to about 500 px and no further** (asking for 375 or 390 gives
  500), and a first call on a maximised window may not take. Read `window.innerWidth` back
  after every resize. 600 px and wider is reliable; a phone width needs the operator's device
  Emulator. A height taller than the screen is cut to the screen.
- **The window can go back to full size during the run** (seen after a page failed to load), and
  the next `resize_window` call then restores the earlier size, not the one asked for. Read
  `window.innerWidth` on every page you measure or click by coordinate on, not only after a
  resize, and resize again when it is off.
- **Click coordinates belong to the last screenshot.** After a resize or a layout change take a
  new `screenshot` in its own call before clicking by coordinate: inside one `browser_batch`
  the coordinates still refer to the screenshot from before the batch, and the click is refused
  as outside the frame. Clicking by `ref` (from `find` / `read_page`) has no such limit.
- **`find` does not see the Hello Retail widget button.** `#addwishPageAdd` is not in the
  accessibility tree: get its position with `javascript_tool`
  (`getBoundingClientRect()`) and click that coordinate. The same goes for the widget's Show
  toggles.
- **`navigate` can stop a `browser_batch`.** On a slow page it reports that the new page could
  not be confirmed and the rest of the batch does not run; the tab can also land on Chrome's
  error page. Read the tab state, `navigate` again on its own, then continue.
- **Console errors from the operator's extensions are not findings.** An exception at `:0:0`
  with "A listener indicated an asynchronous response…" comes from a browser extension, not from
  the shop or Hello Retail. Leave it out of every console verdict.
- **The network list survives a navigation on the same site.** After a real click on a tile
  that opens the product page, `read_network_requests` still lists the
  `/serve/collect/click` request the click sent.
- **A `file://` URL cannot be opened.** Serve the folder on localhost instead
  (`python3 -m http.server 8765 --bind 127.0.0.1` from that folder, then
  `http://127.0.0.1:8765/<file>`), and stop the server when the check is done.
- **A screenshot is a file only when the tool result names its path.** Check the file exists
  before linking it.

- **The reference is the shop's own product grid** — the paginated category grid. Never a
  third-party recommendation widget, and never a tile inside a Hello Retail box (`.aw-item`,
  `[data-aw_source]`, `#aw-box-…`).
- **The plugin's browser is not connected** → do not fetch the page yourself. Ask the operator
  to connect it (Claude in Chrome: the extension; Playwright, where the plugin ships it: its
  `browser-login` skill), or to
  paste the rendered tile HTML from DevTools — one full product card, and ideally a sale and a
  sold-out one.
- **Only the customer's public storefront is driven.** No page under my.helloretail.com, apart
  from the login check above.

## Code files (`scripts/*.js`)

Some skills ship measurement scripts written as Playwright code files — `async (page) => { … }`,
run with `browser_run_code_unsafe`. They need Playwright's `page` object (a second tab, a real
key press, a script injected before the page loads), so **they run on the Playwright backend
only**.

On Claude in Chrome do not try to run one, and do not rewrite it on the fly. Each skill says,
next to the script, what to do there: the same check by hand on more samples than usual, with
`javascript_tool` for the measurements and the `computer` tool for real clicks and key presses
(a listener installed with `javascript_tool` records what a real click, key press or scroll did;
read it back afterwards).
Say in the report or the hand-off which checks were done by hand. A check that cannot be done by
hand is recorded as SKIPPED with that reason, never as a pass.

## Close the browser when the work is done

A `playwright*` server keeps its headed Chrome open until `browser_close` is called on it or the
Claude Code session ends. Windows left open pile up, ignore Cmd-Q and block a macOS restart or
shutdown until they are force quit. So every task that drove a Playwright browser ends with this
step:

1. When the browser work is finished — the survey is done, the last screenshot is on disk, the
   report or reply is written — call `browser_close` on **every** `playwright*` server the task
   opened a browser on: `playwright`, each `playwright-NN` worker, and `playwright-profile`.
2. **Also when the task stops midway** — a failed step, a blocked login, the operator cancelling.
   Close first, then report.
3. **Subagents:** a subagent calls `browser_close` on its own worker before it returns. The
   session that started it then closes every worker it handed out again, so a subagent that
   failed or was stopped leaves nothing open.
4. **Not mid-run.** Closing discards the session's consent cookie and on-site widget state, so
   close once, at the end. A skill that another skill invoked (`tile-extractor` from a
   `*-developer` skill, a QA skill run as self-QA after a build) leaves the browser to its caller;
   the last skill of the run closes it.
5. **Login exception:** while the operator is logging in on `playwright-profile`, leave that
   window open. The `browser-login` skill says when to close it.

The five steps above apply to the Playwright backend only. Claude in Chrome is the operator's
own browser — never close it. There, end the task like this:

1. Close the tabs the task opened (`tabs_close_mcp`), and no other tab.
2. Put the window back to the size it had, and empty a cart the task filled.
3. Put the on-site widget's Show toggles back as you found them. The operator's Chrome keeps
   them between visits, so a draft you switched off stays off for the operator. Note the state
   of every row before the first click, and restore it before closing the tab.

## Output

Screenshots and reports are written to `QA/<customer>/…` **in the current working directory**;
the Playwright servers also write their own snapshots and session logs under `QA/screenshots/`
(one sub-folder per worker). Open Claude Code in one dedicated folder for QA work (for example
`~/HR-QA`) and keep that folder out of version control — the reports name customers.
