# The `hello-retail` MCP — capability matrix

What the MCP can and cannot reach, for the triage gate's check 2.

- **§1 Read** — inspect without changing anything.
- **§2 Write** — change something, and **what the change actually does**. Not every write is a
  draft: read §2.0 before any write.
- **§3 Partly reachable** — you can confirm or eliminate the Hello Retail side; the fix itself is
  manual. **Read this before handing anything back**: it is what turns a shrug into a useful reply.
- **§4 Not possible** — no tool exists. Hand back immediately.
- **§5 Traps** — the counter-intuitive ones, each of which has cost a real support cycle.

> **This file is a map, not the territory.** It is compiled from the tool surface the MCP server
> exposes, and the server gains tools over time — synonym, stop-word and query-rule writes arrived
> after an earlier copy of this matrix listed them as impossible, and the whole recommendation
> strategy and Retail Media surface arrived after the copy before this one. If a tool you need is not
> listed, check the live tool list before concluding it does not exist, and fix this file in the
> same session. A stale §4 is the expensive kind of error: it hands back a ticket that was fixable.

---

## 1 · Read — what you can inspect

| Area | Tools | Notes |
|---|---|---|
| **Identity** | `website_getInfo` (by `website-uuid`), `website_listForCompany` (by numeric `company-id`) | companyId → websites → uuid, language, currency. The entry point for everything else. A disabled company's sites still list as `mode: PRODUCTION`, so a wrong company id looks plausible — `../SKILL.md` gate check 1 |
| **Change history** | `auditLog_getEntries` | What changed, who changed it, when, which fields, and whether it was set live. For one config's whole history, filter by **`sequenceKey`**: it stays the same across every version. `sourceId` is one stored *version* — recommendation boxes and Pages configs get a new one on most saves, so that filter returns a single entry and hides the rest. Find the `sequenceKey` by listing the entries for the `resourceType` first and reading it off any entry of that config. Names the **changed fields, not the old values** — recovering those is a supervisor-level lookup (`internal_auditLog_getEntrySnapshots`). Billing entries are company-scoped and absent from a website's log |
| **Product feeds** (**V2 only**) | `feeds_list`, `feeds_get`, `feeds_getLatestRun`, `feeds_listRuns`, `feeds_getRun` | `feeds_getLatestRun` gives timing, **per-field quality diagnostics, log messages and errors** in one call — the "check the plumbing" tool. An empty `feeds_list` does **not** mean no feed: see §5 |
| **Product data** | `productData_get`, `productData_search`, `productData_getChanges`, `productData_getFieldValues`, `productData_getReindexStatus` | Lookup by URL **or** product number. `productData_search` is the dashboard's Product Finder — free text over titles, product numbers, categories, descriptions and brands, and **the way to turn a product the customer named into the id other tools want**. It reads the search index, so a product saved but not yet re-indexed will not appear. `productData_getChanges` returns prior values **with date and source** — the fastest answer to "why did this product stop updating" |
| **Pinned and excluded products per product** | `productData_getAlgorithmOverrides` | What the dashboard's Products finder edits: per product, the products pinned to or excluded from its Alternatives and Bought together results. Read it on a "why does this product show here" ticket. Writable — §2.B |
| **Customer properties** | `properties_list` | Named values (an API key, a shop id) that feeds use. Secret values are never returned. No tool creates or changes one: give the customer the `manageUrl` it returns |
| **Orders** | `orders_list` | Tracked orders in a date range: number, time, total, products with quantity and line total, and **which Hello Retail feature each line is attributed to**. The answer to most "is this order tracked" tickets |
| **Product fields** | `dataFields_getProductFields` | Indexed state, grouping usage, `ALWAYS`/`ALLOWED`/`NEVER` change mode, and which configs and page designs use each field |
| **Content fields** | `dataFields_getContentFields` | Content types: `CATEGORY`, `SITE_PAGE`, `BLOG_POST`, `BRAND`. Fields, indexed state, change mode |
| **Content index** | `contentData_getReindexStatus` | Products and content are **separate catalogs** with separate status calls |
| **Search config** | `search_listConfigs`, `search_getDesign`, `search_getFilters`, `search_getSorting`, `search_getInitialContent`, `search_getLinkContent`, `search_getPersonalization` | `search_listConfigs` returns one entry per key, editable version first; `state` + `draft` tell you **what is actually serving**: `draft: true` means a LIVE version exists and is served, a draft state with `draft: false` was never published. Establish this before diagnosing anything. Returns config keys but **no numeric config ids** — mapping a dashboard URL's id to a key: §5 |
| **Search engines** | `search_listProductEngines`, `search_getProductEngine`, `search_getProductEngineBoosts` / `Elevates` / `Excludes`, `search_listContentEngines`, `search_getContentEngine`, `internal_search_listEngines` | Read `usedByConfigKeys` first — one engine normally serves **every** search surface on the website |
| **Search redirects** | `search_listRedirects` | LIVE and ARCHIVED, with their search words. They apply to every search config of the website. Writable — §2.B |
| **Search vocabulary** | `search_listSynonyms`, `search_listStopWords`, `search_listQueryRules`, `search_getQueryRule` | Writable too — see §2 |
| **Search analytics** | `search_getAnalyticsOverview`, `search_getTopSearches`, `search_getTopSearchesWithoutResults`, `search_getFilterUsage`, `search_getSortingUsage` | The overview breaks down by feature — product, **category, brand**, suggested products, zero-result content. Zero-result lookback is capped at 92 days. Conversational search (beta) has its own: `conversationalSearch_getAnalytics` |
| **Recommendations** | `recoms_list`, `recoms_getGeneralSettings`, `recoms_getPlacement`, `recoms_listDesigns`, `recoms_getDesign`, `recoms_getContextCrawlConfig`, `recoms_getGoogleAnalyticsSettings` | `recoms_list` carries `key`, `name`, `type` (`FRONT_PAGE`, `CATEGORY_PAGE`, `PRODUCT_PAGE`, `CART_PAGE`, `E404_PAGE`, `UPSELL_STEP`, `SEARCH_PAGE`, `OTHER`), `state`, `draft`, `designKey` and last-changed. A LIVE recommendation with a pending draft is listed **twice under the one key** — `state` tells the rows apart. Every tool resolves a key **to the draft**, so a read shows the draft and a write never touches what the shop serves. General settings, placement, crawl config and GA are **separate facet reads**. Archived and standard designs are read-only — `recoms_copyDesign` makes an editable copy |
| **Recommendation strategy** | `recoms_getAlgorithm`, `recoms_listBestPracticeAlgorithms` | **Readable — this was listed as impossible until the server gained it.** Returns the ordered steps that fill the box, the global filters every step draws through, `productCount`, `filterByGroupingKey`, `filterableFields`, and `matchesBestPractice` (the best-practice algorithm the steps still run unchanged, `null` once tuned). Steps are numbered from 1 **as the dashboard labels them** — report them by that number, it is what the customer sees. Step catalogue, filter operators and `$context` expressions: `docs://product-algorithms/format`, served by `docs_get` |
| **Recom analytics** | `recoms_getAnalyticsForKey`, `recoms_getAnalyticsDailyForKey`, `recoms_getAnalyticsGrouped`, `recoms_getAnalyticsTotals` | |
| **Pages configs** | `pages_listConfigs`, `pages_getConfig`, `pages_getConfigProductFilters`, `pages_getConfigProductBoosts`, `pages_getConfigUrlOverrides` | The DRAFT version is returned when it exists; `liveVersionExists` flags a serving LIVE. Core settings, product filters, boosts and URL overrides (pinned products or other boosts on one URL) are **separate facet reads** |
| **Pages designs** | `pages_listDesigns`, `pages_getDesign`, `pages_getDesignFilters`, `pages_getDesignSorting` | Templates (HTML/Liquid, JS, CSS); visitor-facing filter and sorting settings are separate facets |
| **Pages analytics** | `pages_getAnalyticsOverview`, `pages_getTopPages`, `pages_getUrlBreakdown` | **Only LIVE pages produce analytics** — drafts serve nothing, so empty numbers on a draft are expected |
| **Newsletter designs** | `newsletterContent_listDesigns`, `getDesign`, `getRenderingInfo`, `renderDesign`, `listStarterTemplates`, `getStarterTemplate` | A design carries its own lifecycle state (New, Draft, Internal review, Live, Archived), but **there is no draft-of-a-LIVE-design mechanic** the way Search, Recommendations and Pages have one — so reading a design's state tells you nothing about a pending edit, because edits land in place. §2.B |
| **Newsletter campaigns** | `newsletterContent_listCampaigns`, `getCampaign`, `getCampaignAlgorithm`, `listSentCampaignsForTemplate`, `previewCampaign` | The dashboard's **Auto** (`TEMPLATE`), **Rolling** (`AUTORESET`) and **Manual** (`NORMAL`) campaigns are three separate pages there and **three separate `listCampaigns` calls** here — one `type` per call. A rolling or manual campaign carries its **own copy** of the design, so `designId` reads back as `"custom"` once the saved design moved on: normal, not an error. The per-send records an Auto campaign accumulates are **not** in `listCampaigns` — read them with `listSentCampaignsForTemplate`. `previewCampaign` shows the products a named recipient would actually get, and persists nothing |
| **Newsletter analytics** | `newsletterContent_getAnalyticsForCampaign`, `getAnalyticsDailyForCampaign`, `getAnalyticsProductsForCampaign`, `getAnalyticsGrouped`, `getAnalyticsTotals` | Figures split into identified and unidentified recipients. **An Auto campaign config never serves and so never has figures of its own** — add up its sends with `getAnalyticsGrouped` instead of reporting zero |
| **Retail Media** | `retailMedia_listCampaigns`, `retailMedia_getCampaign`, `retailMedia_getSettings`, `retailMedia_getAnalytics` | **Reachable — this area was listed as having no tools at all.** Campaign `status` is `REVIEW` / `SCHEDULED` / `ACTIVE` / `ENDED` / `CONCLUDED` / `ARCHIVED`; archived ones are a separate list (`archived=true`). `retailMedia_getSettings` gives the banner placement sizes and where campaigns may appear — **a website with no sizes configured cannot take banner campaigns at all**, which is the answer to most "why can't we book a banner" tickets. `estimatedSpend` in analytics is views × CPM, an estimate, **not a billed figure** |
| **Product Agents** | `productAgents_getSettings`, `productAgents_getChannels`, `productAgents_getAnalytics` | Channel state, and whether a Klaviyo conversion metric is configured — **analytics stay unavailable until one is** |
| **Product intelligence** | `productIntelligence_getTopProducts` | |
| **API integration** | `apiLog_getStats`, `apiLog_getEntries` | Recording is **off by default**, runs in a fixed three-day window, and entries auto-delete seven days after capture — it reproduces a problem happening now, not one from last month. A count of zero usually means recording was not on, not that there was no traffic |
| **Supervisor-only** | `internal_getMcpRequestLog`, `internal_getMcpRequestLogFacets`, `internal_getProductAgentCreditStatus`, `internal_getProductAgentCreditUsage`, `internal_getProductAgentMessageStats`, `internal_auditLog_getEntrySnapshots`, `internal_feeds_listV1Configs`, `internal_feeds_getV1Config`, `internal_getMcpWeeklyUserUsage`, `internal_crm_listSignupAttribution` | Cross-company. Useful for "did our tooling actually run" and Product Agent credit questions |
| **Hello Retail docs** | `docs_list`, `docs_get` | |
| **Contacting Hello Retail** | `features_requestContact`, `feedback_send` | Not reads: the first asks sales to contact the signed-in user about a feature outside the agreement, the second sends feedback to the plugin team. Only after a yes |

**`auditLog_getEntries` is the most under-used tool on this list.** For any ticket phrased as "it
worked last week" or "nothing changed on our side", it names the change and when — before you
reproduce anything.

## 2 · Write — and what the write actually does

### 2.0 · The rules that govern every write

**Hello Retail does not have one publishing model.** Some edits sit safely in a draft, some are
serving the moment they are saved, and some are saved instantly but invisible until a re-index.
Which one you are in decides whether an edit on a live store is routine or an outage. Assuming
everything drafts is the single most dangerous mistake available here.

| Rule | What it means |
|---|---|
| **Drafts are automatic — in model A only** | A model-A write edits an existing draft in place, and **creates one from the current LIVE version when no editable draft exists**. You never have to ask an operator to hand-make a review copy first |
| **Publishing is never possible — where there is something to publish** | No MCP tool promotes a draft to LIVE; that is always a human step in the dashboard, and worth saying explicitly when handing work back. **The trap is the inverse case:** Newsletter Content designs and campaigns have no draft to promote — they are created LIVE and edited in place (§2.B), so waiting for an operator to "publish" them is waiting for a step that does not exist, and the change is already out |
| **Some replacements are full, not partial** | `search_updateFilters`, `search_updateSorting`, `search_updateInitialContent`, `search_updateLinkContent`, `pages_updateDesignFilters`, `pages_updateDesignSorting`, `pages_updateConfigProductFilters`, `pages_updateConfigProductBoosts`, `retailMedia_replaceBannerSizes`, `recoms_updateContextCrawlConfig`, the lists of `pages_updateConfigUrlOverride`, `productData_setAlgorithmOverrides`, `productData_updateFeatureVisibility` and `search_updateRedirect`, and each list argument of `recoms_updateAlgorithm`, `newsletterContent_updateCampaignAlgorithm` and `newsletterContent_updateCampaignFixedProducts` replace the **entire** list. Always `get*` first and send back the complete set, or you silently disable everything you omitted. (`search_updateDesign`, `feeds_update`, `recoms_updateDesign`, `recoms_updatePlacement`, `recoms_updateGeneralSettings`, `recoms_updateGoogleAnalyticsSettings`, `newsletterContent_updateCampaign`, `pages_updateDesign` and `pages_updateConfig` *are* partial patches) |
| **Indexing writes trigger a re-index** | `dataFields_updateProductFieldsIndexing` and `dataFields_updateContentFieldsIndexing` trigger a full catalog re-index on any real change. Batch every field into one call; never loop |

### 2.A · Draft — a person publishes it

The edit never touches what is serving. This is the model the `*-developer` skills are built on.

| Area | Tools | Notes |
|---|---|---|
| **Search design** | `search_updateDesign` | `inputTemplate`, `resultTemplate`, `resultStyles`, `initializationCode`. Partial patch, and **a part of a field can be changed on its own** with `edits` (old text → new text), so a small fix does not resend the whole field: `${CLAUDE_PLUGIN_ROOT}/docs/design-writes.md` → *Search: send only the part that changed*. Edits a config already in `INTERNAL_REVIEW` / `REVIEW`, else forks a draft from LIVE |
| **Search config creation and name** | `search_createConfig`, `search_createProductEngine`, `search_setConfigProductEngine`, `search_renameConfig`, `internal_search_setConfigDraftState` (supervisor only: whether the customer sees the draft) | Target `MOBILE` / `DESKTOP` / `BOTH` / `NONE`; on `DESKTOP` / `BOTH`, `desktopDesign` `OVERLAY` / `EMBEDDED` picks the desktop design (embedded when omitted). **`BOTH` creates two configs** — mobile and desktop are separate per-device configs |
| **Search facets, sorting, panels, link content** | `search_updateFilters`, `search_updateSorting`, `search_updateInitialContent`, `search_updateLinkContent` | **Full replacement.** extraData fields must be indexed first. `initialContent.productSources`: `TOP`, `MOST_BOUGHT`, `MOST_VIEWED`, `RETARGETED`, `RECENTLY_BOUGHT`, `RECENTLY_CREATED`, `RANDOM`, `MANUAL`, `SEARCH`. `linkContent` types: `CATEGORY`, `SITE_PAGE`, `BLOG_POST`, `BRAND`, each at most once |
| **Recommendations** | `recoms_create`, `recoms_updateAlgorithm`, `recoms_applyBestPracticeAlgorithm`, `recoms_updateGeneralSettings`, `recoms_updatePlacement`, `recoms_updateSelectedDesign`, `recoms_updateDesign`, `recoms_updateContextCrawlConfig`, `recoms_updateGoogleAnalyticsSettings`, `recoms_copyDesign` | **Every one of these auto-drafts a LIVE recommendation** and leaves it DRAFT for dashboard review. **The strategy is writable — this was listed as impossible.** `recoms_updateAlgorithm` replaces the **whole** step list (§2.0) and a recommendation must keep at least one step; `recoms_applyBestPracticeAlgorithm` swaps the steps only, **keeping the shop's own global filters**. `recoms_create` makes a new recommendation from a best-practice algorithm for the page type — born DRAFT, showing nothing until published, and its `placementDivExample` is the div the shop pastes into the page. General settings cover name, type, `productCount`, `responsiveMode`, `priority`, `renderIfEmpty` and `retailMediaInjectionMode`. Design edits auto-draft **every** LIVE recommendation using that design. Placement: `selector`, `selectorMode` (`NORMAL` / `LIVE_ONCE` / `LIVE_MULTI`), `insertMode` (`REPLACE` / `PREPEND` / `APPEND` / `BEFORE` / `AFTER`); an empty-string selector resets to `#hr-recom-<key>` |
| **Pages configs** | `pages_createConfig`, `pages_copyConfig`, `pages_updateConfig`, `pages_updateConfigProductFilters`, `pages_updateConfigProductBoosts`, `pages_addConfigUrlOverride`, `pages_updateConfigUrlOverride`, `pages_deleteConfigUrlOverride` | Create and copy land in `DRAFT`. **A URL override pins products, or changes the boosts, on one URL only.** `pages_updateConfig` partial-patches name, design, show-OOS and score boost; **the filter and boost lists replace in full**. `pages_copyConfig` can target another website of the same company |
| **Pages designs** | `pages_createDesign`, `pages_copyDesign`, `pages_updateDesign`, `pages_updateDesignFilters`, `pages_updateDesignSorting` | `pages_updateDesign` partial-patches name and templates; saving updates DRAFT configs in place and auto-drafts LIVE ones. **`pages_copyDesign` is the route to edit an archived design** |
| **Retail Media campaigns** | `retailMedia_createProductCampaign`, `retailMedia_createBannerUpload`, `retailMedia_createBannerCampaign` | Created in **REVIEW**; publishing is a dashboard step by design — **a live campaign spends the advertiser's budget**. Every argument is a commercial decision the customer owns (which products run, at what CPM, over which dates, whether a goal stops it): ask rather than infer, and show what you are about to create before calling. Banner artwork must cover **every** placement size `retailMedia_getSettings` lists, at **twice** those dimensions: `retailMedia_createBannerUpload` gives one upload link per size and the `bannerImageId` the campaign needs (`docs://mcp/uploads`). No tool generates or resizes imagery |

### 2.B · Immediate — live on save, no review, no undo

**The change is serving the next request.** There is no draft and no publish step. Never call one
of these to "try something".

| Area | Tools | Blast radius |
|---|---|---|
| **Product search engines** | `search_updateProductEngine`, `search_updateProductEngineBoosts` / `Elevates` / `Excludes`, `search_updatePersonalization` | **Wider than it looks: one engine normally serves every search surface on the website.** Read `usedByConfigKeys` first — "just tuning a boost for the overlay" changes the full results page too |
| **Content search engines** | `search_updateContentEngine` | As above, for content |
| **Search redirects** | `search_addRedirect`, `search_updateRedirect` | Live at once for every search config of the website. There is no delete: set `state` to `ARCHIVED`. A search word belongs on one LIVE redirect only, so read `search_listRedirects` first |
| **Pinned and excluded products per product** | `productData_setAlgorithmOverrides` | At once, in **every** recommendation that runs Alternatives or Bought together for that product. Confirm the lists with the customer first |
| **Hiding a product from a feature** | `productData_updateFeatureVisibility` | At once, and it survives feed runs. `hiddenIn` is the complete list: send back what `productData_get` shows in `disabledInFeature` plus the change |
| **Retail Media banner sizes** | `retailMedia_replaceBannerSizes` | **Replaces every size**: read `retailMedia_getSettings` first. Existing campaigns are not re-rendered; the reply lists the ones that now need new artwork. Show the customer the new list first |
| **Running a feed now** (**V2 only**) | `feeds_run`, then `feeds_getRun` until `DONE` or `INTERRUPTED` | **Writes to the live catalogue, also when the feed is INACTIVE.** With `deleteProductsMissingFromFeed` on, every product the feed did not return is marked as deleted: check it with `feeds_get` first. An ARCHIVED feed is refused |
| **Query rules** | `search_addQueryRule`, `search_updateQueryRule`, `search_deleteQueryRule` | Live on save |
| **Product feeds** (**V2 only**) | `feeds_create`, `feeds_update` | **A feed has no draft.** `state` is only `ACTIVE` / `INACTIVE` / `ARCHIVED`, and the next run of an ACTIVE feed uses whatever was saved. Created `INACTIVE` by default — **never activate without an explicit ask**. `feeds_update` covers url, format, pagination, auth, headers, `transformationCode`, `crawlConfig`, safety stops, `runIntervalSeconds` and `deleteProductsMissingFromFeed` (`true` by default: set `false` on a feed that carries only part of the catalogue or only enriches existing products). **A `state` change through `feeds_update` returns success but does not persist** — read it back with `feeds_get` and have the operator flip it in the dashboard |
| **Product Agents** | `productAgents_updateAgent`, `productAgents_updateSettings` | Per-agent state, channels, prompts, thresholds, filters, and the shared settings — all live on save |
| **Newsletter designs** | `newsletterContent_createDesign`, `newsletterContent_updateDesign`, `newsletterContent_copyDesign`, `newsletterContent_createAssetUpload` (upload links for the design's images; the design must exist first) | **There is no draft for these.** A created or copied design is LIVE at once. An edit reaches Auto campaigns immediately and, because tile images are fetched when the recipient opens the mail, **it also changes the pictures in newsletters already sitting in inboxes** (trailing up to ~30 s). Manual and Rolling campaigns render their own copy and are unaffected until someone re-saves them in the dashboard. `copyDesign` is the safe route to change a design live campaigns use: copy it, edit the copy, repoint the campaign in the dashboard |
| **Newsletter campaigns** | `newsletterContent_createCampaign`, `updateCampaign`, `updateCampaignAlgorithm`, `updateCampaignFixedProducts`, `clearCampaignProducts` | Created **LIVE**, and the type (`TEMPLATE` / `AUTORESET` / `NORMAL`) **can never be changed** — the wrong one has to be created again. An algorithm edit reaches the campaign at once but never the newsletters already out: a manual campaign's recipients keep their products forever, a rolling campaign's until `autoresetDays` old, an Auto campaign's from the next send. **Preview before you write** — `previewCampaign` takes the same unsaved `steps` and `filters`. `includeProductIds` pins to every recipient and **ignores the campaign's filters**, so a pinned product shows even when out of stock; `defaultProductIds` reach **only** recipients Hello Retail has no behaviour on. `clearCampaignProducts` gives every recipient a fresh selection at the next open, **also in newsletters already in inboxes** |
| **API logging** | `apiLog_setLogging` | A support action — no sign-off from the customer is needed, but know what it records: full request and response bodies for three days, and the tracking endpoints carry the website's own end-customers' e-mail addresses, cart contents and order contents. Read entries without bodies unless the problem needs them; switch it off as soon as the reproduction is captured. Nothing from the log goes into a ticket, a hand-off document, or this repository |

### 2.C · Saved now, visible after a re-index

The write succeeds immediately and reads show it, but shoppers see nothing until the catalog
re-indexes. A re-index is scheduled a few minutes out rather than starting at once, so further
edits fold into the same run. Plan around the delay; a customer who needs it sooner re-synchronizes
the feed from the dashboard.

| Area | Tools | Visible when |
|---|---|---|
| **Synonyms** | `search_addSynonyms`, `search_updateSynonym`, `search_deleteSynonym`, `search_replaceSynonyms` | After the next product re-index |
| **Stop words** | `search_addStopWords`, `search_updateStopWord`, `search_deleteStopWord`, `search_replaceStopWords` | Next search — but the *indexed product text* only catches up at the next re-index |
| **Field indexing** | `dataFields_updateProductFieldsIndexing`, `dataFields_updateContentFieldsIndexing` | After the re-index the change itself schedules. Only `ALLOWED` (extraData*) fields; fields in use by a config cannot be un-indexed |

**Synonyms, stop words and query rules are writable.** This is the most common false hand-back — a
"searching X should also find Y" ticket is fixable here. But it is **not** a draft: see which model
it lands in above.

## 3 · Partly reachable — confirm the HR side, hand over the rest

The fix is manual, but you can narrow it. Do this *before* writing the hand-back; it is the
"what I can confirm" paragraph of reply template A.

| Cause | What you can confirm via MCP | What stays manual |
|---|---|---|
| **Content missing from search** (brand, category, blog, page) | **Three different problems — only the third is a hand-back.** (1) Is the type enabled on the LIVE config? `search_getLinkContent`; if `BRAND` / `BLOG_POST` / `CATEGORY` / `SITE_PAGE` is absent that alone explains it, and `search_updateLinkContent` **fixes it**. (2) Are the content fields indexed? `dataFields_getContentFields` → `dataFields_updateContentFieldsIndexing` **fixes it**. (3) Is the item missing from the content index altogether? | Only (3) — the content feed itself. Reaching for "no content tooling exists" without doing (1) and (2) is wrong |
| **Legacy V1 feed** | Read the old configuration: `internal_feeds_listV1Configs`, `internal_feeds_getV1Config` | Editing or re-running it. The route forward is a V2 migration — the `feed-migration` skill |
| **Product Agents / Klaviyo** | The Hello Retail side: `productAgents_getSettings`, `getChannels`, `getAnalytics`, credit status and message stats | Anything inside the customer's Klaviyo account — flows, templates, list membership, sending |
| **Integration says "the API isn't working"** | Whether calls arrive and how they fail: `apiLog_getStats`, `apiLog_getEntries` (enable first with `apiLog_setLogging` — see the data-handling rule in §2.B) | The customer's own code and infrastructure |
| **Newsletter tile renders wrong** | The real rendered output: `newsletterContent_renderDesign` plus `getRenderingInfo` | Sending, list selection and the ESP side |
| **"Nothing is tracking"** | Nothing directly — rule out the logged-in reporter first, then check `search_getAnalyticsOverview` / `recoms_getAnalyticsTotals` for whether *any* events land | The tracking script on the storefront. §4 |

## 4 · Not possible — hand these back

No tool exists. Say so in the **first line** of the reply and do not investigate around it.

| Not possible | What to say / who does it |
|---|---|
| **Content feeds** — the source populating categories, brands, blog posts and site pages. No config read, no run history, no errors, no re-sync | Operator checks the content feed in the dashboard. The MCP configures *indexing* and *which types search searches* — not the feed |
| **Individual content item lookup** — there is no `productData_get` equivalent for a brand, category, blog post or page | "Is this brand actually in the content index?" cannot be answered via MCP. Operator verifies in the dashboard |
| **Order feeds** — the configuration and runs | Operator, in the dashboard. The tracked orders themselves are readable: `orders_list` (§1) |
| **Tracking and visitor state** — logged-in status, user bias, tracking-script health, IP filtering | No tool, and a frequent *false* bug: a logged-in staff member sees stale, bias-influenced results. Verify in a clean session before diagnosing anything |
| **Running a search query** | No tool. Query `core.helloretail.com/serve/search` with the config `key` — and **only a LIVE config is queryable**, so a draft cannot be tested this way. Send it from the storefront page (`browser_evaluate` / `javascript_tool`). Replaying the overlay's own `api/v1/search/partnerSearch` request returns only the design shell or the initial content, never the query's results. A shop's `/search?q=…` page can be the platform's own results rather than Hello Retail's, so check which one renders before counting it as a reproduction |
| **Deleting or archiving a recommendation** | Creating one **is** possible (`recoms_create`, §2.A) and so is editing every part of an existing one. Removing one is not — operator, in the dashboard |
| **Editing or re-running a V1 feed** | Read-only (§3). Forward path is a V2 migration |
| **Site selectors / crawler extraction** outside a V2 feed's `crawlConfig` | Operator, in the dashboard |
| **Retail Media: publishing, placements and AI banner generation** | Campaigns, artwork uploads and banner sizes have tools (§1, §2). What stays in the dashboard: publishing a REVIEW campaign, choosing where campaigns may appear, and generating banner artwork with AI |
| **Deleting a search redirect** | Archiving it stops it at once (`search_updateRedirect`, §2.B) |
| **Creating or changing a customer property** | The customer, on the page `properties_list` links to |
| **Triggered Email designs** | No tools. The `triggered-email-developer` skill produces code for an operator to paste; QA via `newsletter-qa`. (Newsletter *Content* designs **are** covered — see §1 and §2.B) |
| **Audience, Insights** | No tools |
| **Inside the customer's Klaviyo** | Flows, templates, list membership and sending. HR's agent settings are readable (§3); Klaviyo's account is not |
| **Company, user, plan and billing administration** | No tools, and out of D&TS scope |
| **Publishing to LIVE** | By design, not omission. Always an operator step in the dashboard |
| **Anything in the dashboard UI itself** | Dashboard reads and writes go through this MCP. Browser automation against my.helloretail.com is banned by team policy and blocked by the plugin's hook |

## 5 · Traps

The counter-intuitive ones. Each has cost a real support cycle.

**An empty `feeds_list` does not mean "no feed".** It means no *V2* feed. The customer may have a
working V1 feed the MCP cannot see. Do not conclude the data must arrive by crawling. Say: "No V2
feed is visible; if this website is on a V1 feed I cannot inspect it — operator, please check the
feed's run history."

**A search config id is not a config key, and the MCP only gives you keys.** `search_listConfigs`
returns config keys but no numeric config ids, while a dashboard URL (`…/search/config/<id>`)
carries only the numeric id. To map one to the other: open the storefront in a browser logged in
to Hello Retail, open the on-site HR widget (`#addwishPageAdd`), go to its Search tab and read the
hrefs of the "Show on My Hello Retail" links next to each config — they carry the config id. Read
the href; do not follow it into the dashboard. The Search tab element (`span.addwish-tabs-tooltip`)
has its click intercepted by the panel, so click its parent (Playwright: `force: true`).

**"Content isn't showing in search" is three problems, not one.** Only the third is a hand-back —
see §3, first row.

**Check the plumbing before the payload.** On any wrong / missing / stale product data ticket,
`feeds_getLatestRun` comes *before* `productData_get` comparisons. Tickets have burned a whole cycle
analysing product fields when the feed had simply been failing for days.

**The customer's stated cause is a hypothesis, not a finding.** Mails arrive pre-diagnosed. Test the
theory, but generate at least one alternative before committing to it.

**Answer the request, not the sentence.** If a mail names one feature but the change obviously spans
others — a site-wide update mentioning only recommendations, a sister domain on the same design —
say so and cover it, or ask. Partial-scope delivery is the most common cause of "partially worked".

**A recommendation's `name` and `type` still do not tell you its algorithm — but you can now just
read it.** `recoms_list` returns a human label ("Top products in category - Box 1") and a page
context (`CATEGORY_PAGE`); neither is the recommendation source, and a label set when it was created
is not a read of what it runs today. What changed is that `recoms_getAlgorithm` settles it in one
call — so inferring the strategy from the name, or handing the question to the operator, is now
itself the mistake. Read `matchesBestPractice` while you are there: non-`null` means the steps are
still the stock best-practice ones nobody has tuned, which is often the finding.

**A newsletter design edit reaches mail that has already been sent.** Tile images are fetched when
the recipient opens the mail, so editing a design repoints the pictures in newsletters already
sitting in inboxes — there is no draft to hide behind (§2.B). Copy the design, edit the copy, and
let the operator repoint the campaign.

**An Auto campaign has no figures of its own.** It never serves; its sends do. Reporting zero from
`newsletterContent_getAnalyticsForCampaign` on an Auto campaign config is a misread — add up the
sends with `getAnalyticsGrouped`, or list them with `listSentCampaignsForTemplate`.

**Some causes are legitimately not ours.** Third-party platform behaviour, customer infrastructure
(a WAF rule blocking the feed reader), and internal platform mechanics all arrive as support
tickets. Name the owner and stop; that is a correct outcome, not a failure.

---

## Related

- `../SKILL.md` — the triage gate and debugging loop that consume this file
- `${CLAUDE_PLUGIN_ROOT}/docs/wiki/support-knowledge/support-knowledge.md` — curated
  support.helloretail.com index
- `${CLAUDE_PLUGIN_ROOT}/docs/wiki/onboarding/data-requirements.md` — what the customer must supply
- `${CLAUDE_PLUGIN_ROOT}/docs/wiki/features/newsletter-content/newsletter-content.md` — campaign
  types and their API names, how a campaign picks products, and why an Auto campaign
  configuration has no figures of its own
- `${CLAUDE_PLUGIN_ROOT}/docs/wiki/features/product-recommendations/product-recommendations.md` —
  the order of suspicion on a "wrong products" ticket
