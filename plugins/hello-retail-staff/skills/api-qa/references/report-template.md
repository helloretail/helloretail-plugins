# [domain] — API QA — [YYYY-MM-DD]

**Verdict:** [FAIL / PASS WITH NOTES / PASS / PARTIAL / NOT TESTABLE]
**Card:** [name + link] · **Project owner:** [name] · **Environment:** [staging / live / both]
**Integration:** [browser calls / server-side / SDK] · **Comments read via:** [Chrome / MCP only]
**API log:** found [on until … / off] · [switched on by Claude at … with operator's OK / operator said leave it off / left as found] · window read: [from–to]
**Test session:** trackingUserId [value of the test browser only, never a shopper's] · started [time UTC]
**Traffic sample:** search [n] · recoms [n] · pages [n] · collect_click [n] requests · [or: staging, no real traffic / PENDING until …]
**Coverage:** [x of y items] · viewports [1440, 375] · not covered: [list]

## Delivery mode

| Feature | Sold | Delivery | Status | Tested here |
|---|---|---|---|---|
| Search | yes/no | API / script / not built | LIVE / DRAFT | yes / no — [skill that covers it] |
| Recommendations | | | | |
| Pages | | | | |

## Endpoint tests

One row per endpoint, in the order tested. Action done on the site → request found in the log.

| # | Endpoint | Action on the site | Time (UTC) | In the log | Result |
|---|---|---|---|---|---|
| 1 | collect/pageview | opened PDP, homepage, category | 10:02 | ✅ 3 entries | PASS |
| 4 | serve/recoms | opened PDP | 10:06 | ✅ 3 requests | ❌ FAIL — R1 not consolidated |
| 5 | collect/click (recoms) | clicked a recom product | 10:07 | ❌ none; nothing sent in the browser | ❌ FAIL — A5 |

## Verdict per feature

| Feature | Verdict | High | Medium | Low | Notes |
|---|---|---|---|---|---|

## Findings

### [n]. [One-line defect] — [High / Medium / Low]

- **Feature / check:** [API Recoms — R2]
- **Source:** [card checklist / card note / found independently]
- **Where:** [page URL, viewport, steps]
- **Expected:** …
- **Actual:** …
- **Evidence:** [endpoint, request time (UTC), share of requests e.g. "14 of 212 (7%)", screenshot]
- **Who fixes it:** [Customer / agency · Hello Retail config · Hello Retail platform (Needs tech)]
- **For the developer:** "[One or two sentences they can act on, with the field name and one example request time.]"

## Card checklist reconciliation

| Checklist | Line | Card tick | Claude's result | Evidence |
|---|---|---|---|---|
| API Recoms - SELF QA | Recoms consolidated into one request | ✅ | ❌ FAIL — 3 requests per PDP | finding 2 |

**Ticks that disagree with the result:** [n] — listed above with ⚠️.

## Known / accepted (from the card)

| Item | Decision | Who, when | Measured |
|---|---|---|---|

## Not tested

| Item | Why | What is needed |
|---|---|---|

## Operator manual list

- [ ] …

## Pending re-checks

- [ ] [check] — re-check after [date], because [e.g. analytics need 24 h of traffic]

## Side effects

- Test cart emptied: [yes / n/a]
- API log: [left as found / switched on at … and off at … / left on until … for a pending re-read — operator switches it off after]
