# API QA checklist

Every item is checked by Claude; a tick on the ClickUp card is never evidence. Tools are
`hello-retail` MCP tools unless marked *(browser)* or *(OPERATOR)*.

Where each item is checked (SKILL.md steps):

- **Step 4 — your own requests**, one endpoint at a time: A1 (browser), A2–A7, A12, S1,
  S4–S6, S8, S9, R1–R4, R7–R9, R12, R13, P1, P3–P5, P8, P9.
- **Step 5 — real shoppers' traffic** (at least 200 entries per endpoint): A2 (share),
  A8, A9, A10, A11, R5, R6. Your own requests are also checked for A10, A11 and R6 in Step 4,
  but a single visitor can't prove a share.
- **Step 6 — data pass**: S2, S3, S7, R10, R11, P2, P6, P7, D1–D5.

The card's own lists map to these items:

| Card checklist line | Items here |
|---|---|
| API log: trackingUserId in the request body | A2, A3 |
| API log: click event where source starts with ps- / pb- / pa- | A5, A6, S1 / R7 / P1 |
| Analytics filling in (search / recoms / pages) | S2 / R11 / P2 |
| Recoms on one page consolidated into one request | R1 |
| Context productNumbers / URLs on product, upsell, cart | R2, R3 |
| Fragment `#aw_source=` exists | A5 (see note there) |
| Nothing pending or locked in Supervisor; algorithms | R10 |
| Personalised boosts = 2; hierarchies priority = 1; OOS boost; duplicate engines; relevance | S7 |
| Hierarchies not removed from feed; show out of stock products | P7 |
| Data - SELF QA: "Only for API-customers: Check click tracking" | A5, A6 |

## A. Every API feature

- [ ] **A1 Requests arrive and succeed.** *(browser)* the status of every request to
      `core.helloretail.com` on every page of Step 4; read the body of each non-200. The API log
      does **not** record failed requests (500 "Recom with key … not found" never appears, and
      `apiLog_getStats` with `CLIENT_ERROR`/`SERVER_ERROR` stays 0), so a clean log is not a
      PASS. `apiLog_getStats` per endpoint still shows that requests arrive. FAIL: a request
      that errors on every load of a page type — name the key or field that causes it.
- [ ] **A2 `trackingUserId` sent.** Step 4: every one of your requests carries your id, under
      exactly that name — check instant search and the results page separately, they are often
      built by different code. Step 5: `apiLog_getEntries` with `includeBodies`, ≥200 entries per
      endpoint; report the share that carry it. FAIL: missing on your requests, under ~95% of
      traffic, misnamed key, empty value. KNOWN when the card records a consent-based omission.
- [ ] **A3 `trackingUserId` stable.** Your test session = one value across search, recoms,
      pages and collect calls. FAIL: new value per page, or a different id on tracking calls.
- [ ] **A4 Page views tracked.** `collect_pageview` entries (or the script's page view) for each
      page you opened in Step 4; URL matches the feed's product URL. On an SPA, also after a
      client-side route change.
- [ ] **A5 Click tracking arrives.** After each of the three test clicks: a `collect_click`
      entry *(log)* or `POST /serve/collect/click` *(browser)*. `#aw_source=` on the link is
      acceptable only for script-tracked setups and is never required. A response "Logged in.
      Click not tracked" only means the test browser is logged in to Hello Retail — the request
      arrived, so it still counts as PASS.
- [ ] **A6 Click source prefix.** `ps-` search, `pb-` recoms, `pa-` Pages. FAIL: missing source,
      wrong prefix, same code reused for every product.
- [ ] **A7 Cart tracking.** `collect_cart` after add-to-cart and after removing; product numbers
      resolve with `productData_get`.
- [ ] **A8 Conversion tracking.** `collect_conversion` entries and/or a healthy order feed
      (`feeds_getLatestRun`, `orders_list`). FAIL: none; products unidentified; URLs of another
      domain. Do not place a test order — OPERATOR item if no recent order exists.
- [ ] **A9 Response time.** `apiLog_getStats` median per endpoint. INFO.
- [ ] **A10 No caching.** Two fresh contexts with different history, same page: personalised
      boxes should differ or at least be requested twice. Compare request count in the log with
      your page views. FAIL: responses cached by agency, CDN or cron.
- [ ] **A11 Keys per domain and environment.** Keys in request bodies vs Step 0's key list for
      *this* domain. FAIL: other domain's key, staging key on live, retired key.
- [ ] **A12 Managed vs unmanaged.** One style per request. FAIL: mixed fields, request rejected
      or silently ignoring settings.

## S. API Search

- [ ] **S1** Click from a search result → click event with `ps-`.
- [ ] **S2** `search_getAnalyticsOverview` shows searches, clicks, CTR for this domain. Zero
      searches with traffic in the log → FAIL (also seen as a platform bug: Needs tech).
- [ ] **S3** `search_getTopSearches`: real words. One-letter terms, `*`, URL-encoded junk, or
      many half-typed terms with almost no clicks (first letters of a word, first digits of a
      SKU) → FAIL (instant search logged as searches, keystroke logging without delay, or a
      missing / wrong `trackingUserId` on the instant-search request — check row 2a).
- [ ] **S4** Filters: one value, two values in one filter, two filters. Request and result agree;
      earlier selections are not duplicated in the request.
- [ ] **S5** Sort and paging: page 2 starts where page 1 ended; sort survives back-navigation.
- [ ] **S6** Nothing hard-coded in the request overrides dashboard settings (fixed sort, fixed
      filter, product count).
- [ ] **S7** Engine settings: `internal_search_listEngines`, `search_getProductEngine`,
      `search_getProductEngineBoosts`, `search_getPersonalization` — personalised boost 2,
      hierarchies priority 1, out-of-stock boost present, no duplicate engines. Relevance: search
      3 product numbers, each returns its product first.
- [ ] **S8** Results shown in the returned order, same count, variants grouped as returned.
- [ ] **S9** API search covers every search entry point (header field, results page, mobile).

## R. API Recommendations

- [ ] **R1** One `recoms` request per page view, carrying all boxes of that page.
- [ ] **R2** PDP boxes: `context` has the product number or URL, and it resolves in the feed
      (`productData_get`). Check host and URL shape (`https://www.` vs bare domain, language path).
- [ ] **R3** Cart and upsell boxes: context = products in the cart / the product just added.
- [ ] **R4** Category boxes: context hierarchy present, and not sent on other page types.
- [ ] **R5** Each key fires only on its page type. Measure the share of requests per key per
      page type — a 404 or front-page key in a large share of PDP requests is a FAIL.
- [ ] **R6** Every LIVE box from `recoms_list` is requested on its page type; every requested key
      is LIVE. Fastest first look: `recoms_getAnalyticsGrouped`, last 30 days — a LIVE box with
      no views isn't being requested. A DRAFT or archived key that is still requested answers
      500 in the browser and is invisible in the log (see A1). Box never requested → WARN and ask
      the PO (left out on purpose → archive it; otherwise the agency builds it).
- [ ] **R7** Click from a recom → click event with `pb-`.
- [ ] **R8** Shown = returned: count, order, no duplicate product across boxes on one page.
- [ ] **R9** PDP recoms relevant to the product (alternatives look alike, not random bestsellers).
- [ ] **R10** `recoms_list` / `recoms_getAlgorithm`: nothing pending or locked; algorithm fits
      the box's page type.
- [ ] **R11** `recoms_getAnalyticsGrouped`: impressions and clicks per box. Impressions with zero
      clicks → FAIL (click tracking). No impressions on a LIVE box → R6.
- [ ] **R12** Recoms load logged-out and without history (cold visitor).
- [ ] **R13** Empty response handled: the storefront hides the box rather than showing an empty
      frame or stale products.

## P. API Pages

- [ ] **P1** Click from a Pages listing → click event with `pa-`.
- [ ] **P2** `pages_getAnalyticsOverview` / `pages_getTopPages`: views, sessions, impressions,
      clicks. Zeros with traffic → FAIL.
- [ ] **P3** Product order on the page = order in the response, on first load and after paging.
- [ ] **P4** Paging / "load more": constant count per load; `firstLoad` true on the first load
      only and present once; "load previous" appears only when there is something before.
- [ ] **P5** Filters, sort and price sort send the right request and the page follows it.
- [ ] **P6** `pages_getConfigProductBoosts`, `pages_getConfigUrlOverrides`: where set, the page
      reflects them (boosted product moves up; override URL shows its products).
- [ ] **P7** Hierarchies present in the feed; "show out of stock products" on *(OPERATOR if not
      readable via MCP)*.
- [ ] **P8** Category request is specific: a main category does not return nearly the whole
      catalogue.
- [ ] **P9** Only needed fields requested. INFO.

## D. Data

- [ ] **D1** Product feed: running, count stable across the last runs (`feeds_listRuns`).
- [ ] **D2** Five sampled products: price, old price, stock, image match the storefront.
- [ ] **D3** Order feed present and its last run succeeded.
- [ ] **D4** Cart and sales statistics present *(OPERATOR — Supervisor)*.
- [ ] **D5** Analytics per domain for every API feature, not only the main domain.
