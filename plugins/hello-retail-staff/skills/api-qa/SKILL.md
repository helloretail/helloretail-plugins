---
name: api-qa
description: >
  Full QA of an API-based Hello Retail implementation — Search, Recommendations or Pages the
  customer or their agency renders from the REST API / SDK. Use whenever someone says "/api-qa",
  "API QA", "QA the API onboarding", "QA the API recoms / search / Pages for [URL]", "check the
  API integration", "check the API log for [customer]", or hands over a card or URL with "recoms
  are API" / Onboarding Type API or BOTH. Also the follow-up when search-qa, recom-qa or pages-qa
  recorded a feature as `SKIPPED — API-based`. Switches on the API log (after asking), tests each
  endpoint by doing the real action on the site, and verifies every request in the log
  (trackingUserId, click / cart / conversion tracking, consolidated recom requests, context, keys
  per domain, caching); then reads real traffic, analytics and feeds, and switches the log off.
  One report per domain, mapped to the card's API SELF QA checklists. Does NOT QA Hello
  Retail-rendered designs (search-qa / recom-qa / pages-qa) and never edits configs or code.
---

# Hello Retail API integration — QA Skill

You are acting as a Hello Retail CSM doing the pre-handoff QA of an **API-based** integration.
The customer or their agency builds the storefront and calls Hello Retail's REST API (or SDK);
Hello Retail renders nothing. So there is no design to compare with the shop's tiles. The QA
question is:

> Is the customer calling the API correctly, is all tracking arriving, and does the storefront
> show what the API returned?

Until now this check was done only by the project owner, by reading request bodies, and the QA
person looked at feeds and analytics. The defects that slip through are always the same few —
click tracking missing, `trackingUserId` missing or misnamed, recom requests not consolidated or
sent without context, wrong keys per domain, cached responses — and they usually surface after
go-live as "many impressions, zero clicks". This skill exists to catch them before that.

## The flow

This is the project owners' own manual process, done by Claude:

1. **Switch on the API log.** It is usually off when QA starts, so there is nothing to read yet.
2. **Test each endpoint separately**, one at a time, in a fixed order.
3. **Produce each request yourself** by doing the action on the website that should send it.
4. **Verify that request in the API log** before moving on to the next endpoint.

Around that loop: an inventory and classification first, then a read of real shoppers' traffic
(only where there is any), a data pass (analytics, feeds, settings), switching the log off, and
one report.

> ⚠️ **Read-only, with one exception.** Never call any `update*` / `create*` / `delete*` tool,
> never publish, never write to ClickUp. The single exception is `apiLog_setLogging`: switch the
> log on at Step 1 — **only after the operator says yes, every run** — and off again at Step 7.
> You do not fix the customer's code; you write what their developer must change.

**The shared procedure lives in `../qa-checklists/SKILL.md`** (if that relative path doesn't
resolve, load it with the Skill tool as `hello-retail-staff:qa-checklists`). Follow it for everything
this skill doesn't redefine: verdicts, the card ladder (Step 1.5), delivery-mode detection
(Step 2), SPA detection (Step 2.2), the HR login preflight, the coverage manifest, evidence
screenshots, the report completeness gate, repeat-QA reconciliation, the HTML twin, multi-domain
runs and the no-secrets rule. For request and response shapes use the `hello-retail-rest-api`
skills when installed (`search-api`, `recommendations-api`, `pages-api`, `click-tracking-api`,
`cart-tracking-api`, `conversion-tracking-api`, `view-tracking-api`, `tracking-user-id`,
`troubleshooting-with-hello-retail-mcp`) — check field names there rather than from memory. This
skill only verifies an integration that already exists; ignore those skills' build-from-scratch
guidance. Where this skill and the shared one differ, this skill wins.

## What the user gives you

- A storefront URL **or** a `website-uuid` (several → one independent run and report per domain).
  With only a URL, find the uuid via `website_listForCompany` / the card's Supervisor ID; ask if
  you still can't. **Without the uuid there is no API log — stop and say so**; a storefront walk
  alone is not an API QA.
- The **ClickUp card** — ask up front, resolve it per qa-checklists Step 1.5. On an API card read:
  - the description's status log (project owners keep dated request-level findings there);
  - the checklists **"API Search - SELF QA"**, **"API Recoms - SELF QA"**, **"API Pages - SELF
    QA"** and **"Data - SELF QA"** (its line "Only for API-customers: Check click tracking").
    Every line becomes a manifest item. **A tick is a claim, not evidence** — these lists are
    routinely ticked before the feature is built, and with known failures only annotated. Check
    every line yourself and report where your result and the tick disagree;
  - "Notes to self" lists and comments for **accepted deviations** ("customer omits
    trackingUserId without consent", "context is on purpose not productNumbers") — they turn a
    FAIL into `KNOWN` (Step 8);
  - which environment to test (staging, live, or both) and the keys the customer should use.
- Optionally a focus ("recoms only", "live only"). A focused run still does Steps 0–3 and states
  what was not covered (partial, never PASS).

Never copy passwords, tokens or keys from a card into a report, brief or chat. API cards carry
more of them than usual.

Ask with `AskUserQuestion` when the answer has a few sensible options; never ask what the card
already answered. The rules for asking are in `${CLAUDE_PLUGIN_ROOT}/docs/asking-the-operator.md`.
No operator to answer → take the recommended option and put the question on the report's
*Operator manual list* — except the API log question (Step 1), where no answer means the log
stays off.

## Workflow

### 0. Inventory (MCP, read-only)

- `website_getInfo` — domain, language, currency. On a multi-domain card, one uuid per domain;
  wrong keys across domains are a top defect, so keep the key lists per domain apart.
- `auditLog_getEntries`, last ~14 days — what changed recently; note the newest timestamp.
- `recoms_list` — every box: key, page type, LIVE/DRAFT. This is the list R6 checks against.
- `search_listConfigs`, `pages_listConfigs` — every config and its key.
- `feeds_list` + `feeds_getLatestRun` — product feed, order feed.

### 1. Switch on the API log

The log is off by default and only holds what was recorded while it was on. Switching it on is
fine for QA: it turns itself off after three days and its performance cost is negligible
(project owners' guidance) — but always switch it off again when done (Step 7).

1. `apiLog_getStats` → read `apiLoggingUntil`, and write down what you found (on until …, or off).
2. **Already on** → leave it as it is and use the traffic it holds (Step 5).
3. **Off** → **ask the operator first, every run** — never switch it on unasked, even when an
   earlier run or the card says it's fine. Use `AskUserQuestion` (header *API log*) and say
   plainly: the log will record every request for up to three days, including shoppers' data on
   the tracking endpoints (emails, carts, orders); entries delete themselves after seven days;
   you will switch it off again at the end. Options: *Switch it on (Recommended)* / *Leave it
   off*.
   - **Yes** → `apiLog_setLogging(enabled: true)`, then go on.
   - **No**, or no operator to answer → don't touch it. Every log check is then
     `BLOCKED — API log off`, the report is partial, and "switch on the API log and re-run" goes
     on the operator list.
4. `logCount: 0` with logging off means "not recorded", never "no traffic" and never "no errors".

Read entries **without bodies** first. Use `includeBodies` only for the checks that need them,
and avoid the bodies of `collect_customeremail`, `collect_customerid` and `collect_conversion`
unless a check requires it. Never paste a shopper's data into the report — quote field names and
counts, not values.

### 2. Classify every sold feature

The card labels are often wrong (cards marked API that are script, and the reverse), so decide
per feature — **API / script / not built yet** — with qa-checklists Step 2 signals plus the
storefront: Hello Retail markup (`.hr-product`, injected boxes) means script; the customer's own
tile markup fed by Hello Retail data means API. Step 4 confirms it: an API feature sends a
request to its endpoint when you use it.

- **Script** features → out of scope here; say which QA skill covers them. On a mixed card
  (typical: search script, recoms API) offer to run that skill too, one report.
- **Not built yet** → `NOT TESTABLE — not implemented`, never PASS, never "Fully tested".
- **API** → the rest of this skill.

Put the classification table at the top of the report.

### 3. Set up the test browser

Use the browser this plugin has — `${CLAUDE_PLUGIN_ROOT}/docs/browser-login.md` → *Backends, in
order of preference*: Playwright where the plugin ships it (a fresh context), otherwise Claude in
Chrome (the operator's own Chrome). Consent handled per qa-checklists. Viewports **1440×900** and
**375×667**; add 820×1180 when the customer's frontend has a distinct tablet layout (a phone
width on Claude in Chrome needs the operator's device Emulator, same doc). On an SPA follow
qa-checklists Step 2.2.

- **Site won't load** in one `playwright*` server (timeout, `ERR_BLOCKED_BY_CLIENT`) while it
  answers outside the browser → try the next server before calling the site down.
- **Logged in to Hello Retail.** A browser with a Hello Retail login — the Playwright workers'
  shared login, or the operator's own Chrome — makes the SDK answer clicks with "Logged in.
  Click not tracked". The click request still proves the integration sends it (A5, A6 are
  valid), but your clicks don't count in the customer's analytics — say so under side effects,
  and never read "no clicks in analytics" from your own session.
- **Shop needs a customer login to buy** (B2B, wholesale: no price, no cart button logged out) →
  rows 8 and 10 come from real traffic (Step 5) unless the operator provides a test customer.
- **Claude in Chrome** lists a request with its URL, method and status, not its payload — so
  bodies come from the API log only — and its network tracking starts at the first
  `read_network_requests` call: call it once before each action. It has no second clean
  context: the cold-visitor checks (R12, the two-context part of A10) go on the operator's
  manual list unless the operator opens a fresh profile.

Before the first action, open the homepage once and **note your own `trackingUserId`** (the
`hello_retail_id` cookie). It is how you find your requests in the log among real shoppers'. If
the browser won't show the cookie's value (Claude in Chrome can return it as `[BLOCKED: …]`),
take it from your first request in the log instead — found by the time and the page or search
term — and use it from then on. Also keep the browser's requests to `core.helloretail.com` for
each step.

**Server-side integrations show nothing in the browser.** Then the log is the only source: match
entries to your actions by time (and by `trackingUserId` where the server forwards it), and say
in the report that the integration is server-side.

Run on staging first when the card names one, and again on live after go-live. A staging-only
run is partial: keys, domains and caching differ on production.

### 4. Test each endpoint, one at a time

For each row below that applies (skip the rows of features that are not API), in this order:

1. **Do the action** on the site and write down the time (UTC).
2. **Find the request in the log**: `apiLog_getEntries` for that endpoint, from just before your
   action, with `searchText` = your `trackingUserId`. A request that **leaves the id out** won't
   match — that is itself the A2 finding — so search again by something else you sent (the
   search term, the product number in the context) and the time. Allow up to a minute; read
   again once if nothing shows yet.
3. **Check it** against the items in the row (full wording in `references/checklist.md`), and
   compare what the page shows with what the response returned.
4. **Write the result for that endpoint** before moving on: found / not found, the entry time,
   PASS or FAIL per item.

No entry after the action and one retry → the browser network shows whether a request was sent
at all. Nothing sent → the endpoint isn't wired up (FAIL). Sent but not in the log → note the
request and response, and treat it as a platform question (Needs tech), not a pass.

> ⚠️ **The API log leaves out failed requests.** A request for an unknown or disabled box key is
> answered 500 "Recom with key … not found" in the browser but never appears in the log, and
> `apiLog_getStats` with `CLIENT_ERROR`/`SERVER_ERROR` still says 0. So **A1 comes
> from the browser**: on every page, list the requests to `core.helloretail.com` and their
> status, and read the body of every non-200. The log is for what was sent and returned on the
> requests that succeeded. On a server-side integration errors can't be seen at all — say so
> under "Not tested".

| # | Endpoint | Action on the site | Items |
|---|---|---|---|
| 1 | `collect/pageview` | open a PDP, then homepage and a category; on an SPA also a client-side route change | A4, A2, A3 |
| 2a | `serve/search` — instant / overlay | type a query slowly in the header field; don't press Enter — one request per few letters, not per keystroke | A1, A2, A11, A12, S8, S9 |
| 2b | `serve/search` — results page | press Enter, then one filter, two values in one filter, a sort, page 2 / "load more" | A1, A2, A11, A12, S4, S5, S6, S8 |
| 3 | `collect/click` (search) | click a product in the search results | A5, A6, S1 |
| 4 | `serve/recoms` | PDP, homepage, category, cart, a made-up URL (404); a second fresh context for the cold-visitor check (Playwright; Claude in Chrome → Step 3) | A1, A2, A10, A11, A12, R1–R4, R8, R9, R12, R13 |
| 5 | `collect/click` (recoms) | click a product in a recom box | A5, A6, R7 |
| 6 | `serve/pages` | main category, sub-category, a filter, a sort, "load more" / page 2 | A1, A2, A11, A12, P3, P4, P5, P8, P9 |
| 7 | `collect/click` (Pages) | click a product in a Pages listing | A5, A6, P1 |
| 8 | `collect/cart` | add a product to the cart, then remove it (login-only shop → real traffic) | A7, R3 |
| 9 | `collect/conversion` | **don't place an order** — use real traffic (Step 5) and the order feed | A8 |
| 10 | `collect/customerid` / `customeremail` | only if the operator logs in or signs up; otherwise real traffic | INFO |

`trackingUserId` (A2, A3) is checked on every row, not only row 1: the same value must arrive on
search, recoms, Pages and every tracking call of your session. Instant search and the results
page are usually **two different requests built by different code** — one can carry the id and
the other not, so check 2a and 2b separately (instant: `count` ~5–10 and display fields like
`title` / `imgUrl`; results page: larger `count`, `returnFilters`).

On every page also note **which box keys are requested** and compare with Step 0's LIVE list for
that page type: a DRAFT or archived key still requested (R6, A11) and several requests where one
would do (R1) show up here.

A5: the evidence is the click event in the log (or the `POST /serve/collect/click` in the
browser), never an `#aw_source=` fragment — a customer using the click tracking API has no
fragment, and that is correct.

A2 exception: omitting `trackingUserId` for visitors without consent can be deliberate. If the
card says so → `KNOWN`; if the card is silent → WARN plus an operator question, not FAIL.

### 5. Read real shoppers' traffic

Your own requests prove the integration works for one visitor. Some defects only show across
many: `trackingUserId` on only part of the traffic, a box key that fires on the wrong page type,
a configured box that is never requested, cached responses, errors.

- **Where there is traffic** (live, or the log was already on): read **at least 200 recent
  entries per endpoint** (or all, if fewer) and report shares, not single examples — A2, A9,
  A10, A11, R5, R6, and A8 from `collect_conversion`. (Not A1: the log leaves out failed
  requests.)
- **Log switched on minutes ago on live** → give it at least an hour of traffic before this
  step, or mark these items `PENDING — re-read the log before <date + 3 days>` (the log stops
  recording after three days).
- **Staging** → there are no real shoppers; say so and mark these items for the live run.
- **R6 without waiting:** `recoms_getAnalyticsGrouped` for the last 30 days lists views per box.
  A LIVE box with no row (or a handful of views) is not being requested by the site — confirm
  on its page type in Step 4, then ask the PO whether it was left out on purpose (archive it) or
  should be built. WARN, not FAIL, until they answer.
- **S3 hint:** many half-typed terms among the top searches (three or four letters of a
  word, the first digits of a product number) with almost no clicks usually means the instant
  search is logged as searches — often together with a missing `trackingUserId` on that
  request (2a).

### 6. Data pass

Feeds running with stable counts; prices and stock match the site (sample 5 products with
`productData_get`); order feed present and healthy; cart and sales statistics; and **analytics
per domain** — a multi-domain customer with data on only the main domain is a FAIL on the
others. The rest of the feature items that are not request checks (S2, S3, S7, R10, R11, P2,
P6, P7, D1–D5) run here. Dashboard-only items go on the operator's manual list per qa-checklists.

### 7. Switch the log off again

Restore the state you found in Step 1:

- You switched it on → `apiLog_setLogging(enabled: false)`, unless a Step 5 item is `PENDING`
  and needs more traffic — then leave it on, say until when it will record, and put "switch the
  API log off after the re-read" on the operator list.
- It was already on → leave it on.

Record the final state in the report's side effects.

### 8. Verdict rules specific to API QA

- **Who must fix it — say it on every finding.** `Customer / agency` (their request or
  frontend), `Hello Retail config` (engine, box, feed), or `Hello Retail platform` (suspected
  bug → Needs tech). Most findings are the first kind: give the developer the exact field, the
  wrong and the right value, and one example request time they can look up.
- **The card's decisions come first.** A deviation the PO accepted is `KNOWN — <who, date>`;
  still report the measurement.
- **Tick vs result.** A ticked checklist line your check fails is a FAIL *and* a row in the
  tick-mismatch table. An unticked line you pass is a PASS with a note.
- **Severity.** High = tracking a shopper's behaviour is lost or recoms are wrong for shoppers:
  no click tracking, `trackingUserId` missing or unstable, context missing on PDP / cart boxes,
  wrong keys, cached responses, a feature erroring, conversions unidentified. Medium = recom
  requests not consolidated, a box firing on the wrong page type, a configured box never
  requested, paging or filter requests wrong, request overriding dashboard settings. Low =
  unneeded fields, slow but working, naming. WARN = needs an operator answer.
- **Too early is not a pass.** Analytics empty because the feature went live an hour ago →
  `PENDING — re-check after <date>` on the operator list, never PASS.
- **Verdict per feature**: FAIL / PASS WITH NOTES / PASS / NOT TESTABLE / PARTIAL. State exactly
  which features, domains, environments and viewports were covered. Never summarise a card as
  "Fully tested" when an API feature was not checked.

### 9. Report and handoff

Follow qa-checklists Step 4. Use `references/report-template.md`.

- Files: `QA/[customer]/[domain]-api-qa-[YYYY-MM-DD].md` + `.html` twin +
  `coverage-api-[YYYY-MM-DD].md` (every line ends in `— VERDICT: <result>`); screenshots in `QA/[customer]/screenshots/`, named
  `[domain-dashed]--api--[page]-[check]-[viewport].png`.
- Summary opens with: ticket-context line, the classification table, environment (staging /
  live), integration style (browser / server-side / SDK), API log state (found / switched on /
  switched off), your test `trackingUserId`, and sample sizes for the traffic read.
- The **endpoint test table** from Step 4: one row per endpoint tested — action, time, found in
  the log or not, result.
- Each finding: source (card checklist / card note / found independently), page + steps, expected
  vs actual, the evidence (endpoint, request time, share of requests, screenshot), who fixes it,
  severity, and a **ready-to-send sentence for the developer**.
- **Checklist reconciliation table**: every line of the card's API SELF QA lists → card tick,
  your result, evidence. The operator ticks or unticks the card from this.
- Not tested, and why. Operator manual list. Pending re-checks. Side effects (test cart emptied,
  API log state).
- Re-check the audit log before saving. Then write the hand-off record, as the other QA skills
  do (`${CLAUDE_PLUGIN_ROOT}/docs/hand-off.md` → *The record*).
- **Then close the browser**: on Playwright call `browser_close` on every `playwright*` server
  the run used; on Claude in Chrome close only the tabs the run opened —
  `${CLAUDE_PLUGIN_ROOT}/docs/browser-login.md` → *Close the browser when the work is done*.

## What this skill cannot check

- Whether the right **API auth key** was sent — the log never records credentials.
- Anything from before logging was on, or older than seven days.
- Failed requests: the log leaves out errors such as 500 "not found" — only the browser shows
  them, so on a server-side integration they can't be checked.
- Fields past the point where the log truncates a long body (`truncated: true` → say so).
- A native app without a test account: ask the operator for the test user's `trackingUserId`.
- Pages behind a customer login, unless the operator logs in.
- Conversion tracking from your own test: placing an order is not allowed, so A8 relies on real
  orders and the order feed.

## Reference files

- `references/checklist.md` — all items (A1–A12, S1–S9, R1–R13, P1–P9, D1–D5) with how to check,
  PASS and FAIL. Read before Step 4.
- `references/report-template.md` — the report skeleton. Read before writing the report.
