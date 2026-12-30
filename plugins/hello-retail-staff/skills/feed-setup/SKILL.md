---
name: feed-setup
description: >
  Set up a Hello Retail V2 product feed from scratch — fetch the feed, inspect its schema,
  build an explicit field mapping, generate human-readable transformation code, and create
  the feed via the Hello Retail MCP. Use this skill whenever someone says "set up a feed",
  "create a feed", "new feed for [platform]", "onboard a feed", or provides a feed URL and
  asks to connect it to Hello Retail. Trigger even if the user only provides a URL and a
  website UUID — that's enough to start.
---

# Hello Retail — Feed Setup Skill

This skill takes a raw product feed URL and turns it into a fully configured Hello Retail
V2 feed with explicit field mappings. The output is always a human-readable transform that
a non-technical person can open and understand.

---

<!-- gap-watch:start -->
## Gap watch — when the MCP cannot do a step

While you run this skill, watch for a step the hello-retail MCP cannot do: no tool for it, a tool that errors, or a tool that does not return or change what the step needs.

- Say so in your next reply, with the manual route (what the operator does in the My Hello Retail dashboard). Never work around it by driving my.helloretail.com in a browser.
- A gap that blocks the task → offer the `plugin-feedback` report (`../plugin-feedback/SKILL.md`) right away. A gap with a workaround → offer it once, in your last message of the task.
- One offer per gap per session. Not for typos, MCP authorization, browser login or problems on the customer's own site.
<!-- gap-watch:end -->

## What you need from the user before starting

| Field | Example |
|---|---|
| `websiteUuid` | `00000000-0000-4000-8000-000000000000` |
| `name` | `"my shop feed"` |
| `url` | `https://example.com/feed.xml` |
| `format` | `XML` or `JSON` |
| `headers` | `[{"type": "BEARER", "token": "{{ properties.feed_token }}"}]` (if required) |

If any of these are missing, ask before proceeding.

`headers` is a list, and each entry has a `type`:

```json
{"type": "BEARER", "token": "{{ properties.feed_token }}"}
{"type": "BASIC", "username": "{{ properties.feed_user }}", "password": "{{ properties.feed_password }}"}
{"type": "OTHER", "name": "X-Api-Key", "value": "{{ properties.feed_api_key }}"}
```

`BEARER` and `BASIC` both set the `Authorization` header, so use only one of them. Do not write
the token or password itself into the feed: name a customer property, as above. `properties_list`
shows which names the website has and where the customer adds a missing one. On `feeds_update`,
`headers` replaces all of the feed's current headers.

---

## Execution flow

### Step 0 — Read the plugin info endpoint (Magento 2, WooCommerce, PrestaShop)

When the feed comes from a Hello Retail platform plugin, fetch the plugin's info endpoint
before the feed:

| Platform | Info endpoint | Read it for |
|---|---|---|
| Magento 2 | `/rest/V1/awext/info` (feed Bearer token) | Every attribute code you can put in `extraAttributes` |
| WooCommerce | `/?feed=hello_retail_info` (no auth) | Meta keys and taxonomies you can put in `extraAttributes` |
| PrestaShop | `/modules/addwish/info.php` (older: `addwishinfo.php`) | Languages and countries: whether the feed URL needs `country_id` and `lang_id` |

Note the plugin version in your report. Details and response shapes are in
`${CLAUDE_PLUGIN_ROOT}/docs/wiki/platforms/plugin-info-endpoints.md` and the platform's
reference file below.

**PrestaShop:** if the `default` country id is not among the listed `<country>` elements,
the plain feed URL prices every product with the wrong country's VAT. Add `country_id=<id>`
of the country the shop sells to. Add `lang_id=<id>` for the language to index. Ask the
user which country and language when the info output leaves more than one candidate.

### Step 1 — Fetch and inspect the feed

Fetch the feed URL (with auth headers if provided) and read enough of it to understand
the full schema. You need to see at least 2–3 products to spot fields that are sometimes
empty.

If the feed cannot be fetched (auth limitations, proxy blocks), ask the user to paste
a raw sample directly into the chat. Do not proceed without seeing real feed data.

Note the root structure and the path to the repeating product element — you'll need this
for `itemsPath`.

### Step 2 — Build the field inventory

Go through every field in the feed and decide where it belongs:

- **Native HR field** — indexed, searchable, used by HR's ranking engine (see table below)
- **`extraData`** — plain string values for use in templates
- **`extraDataNumber`** — numeric values for filtering and sorting
- **`extraDataList`** — arrays of strings for multi-value filtering

If a field's purpose is unclear, make a reasonable call and leave a one-line comment saying
what you assumed. Only stop and ask the user if you genuinely cannot determine the
right mapping.

### Step 3 — Write the transformation code

Follow the code style guide below. Read the platform reference file for the platform
you're working with before writing any code.

### Step 4 — Create the feed via MCP

Call `feeds_create` with:

- All five input fields from the user
- `itemsPath` — path to the repeating product element (e.g. `products>product`)
- `requestType` — `SINGLE_REQUEST` or `PAGE_BASED`, depending on the platform: see *One request or
  page by page?* below
- `pageBasedConfig` — only with `PAGE_BASED`; see the same section
- `stopIfFewerThanExpected` and `stopIfMoreThanExpected` — leave both `true` (the default), except
  on the platforms listed in *Keep both page-size checks on, except where they are known to fail*
- `transformationCode` — the transform you wrote
- `deleteProductsMissingFromFeed` — `true` (the default) for a feed carrying the whole catalogue;
  `false` for one that carries a subset or only enriches existing products, since `true` deletes
  every product a full run does not return

### Step 5 — Confirm

Report the feed ID and state. Feeds are always left `INACTIVE` — never activate a feed
unless the user explicitly asks. Tell the user to check the transform with the feed editor's
test in the dashboard, which saves nothing, and **not to run the feed to test it**: see
*Running an INACTIVE feed writes to the live catalogue* below. Then write the hand-off record (`${CLAUDE_PLUGIN_ROOT}/docs/hand-off.md` → *The record*: `customer-handoff` in record mode where the plugin has it; stage `setup-data`; mandatory — do not ask whether to, do not skip): the feed ID, the source type and every
non-obvious transform (why it exists, when it can go) belong in it.

---

## Native HR fields

These are the fields Hello Retail indexes and uses for search, ranking, and personalisation.
Map feed fields here whenever possible — they are more powerful than extraData.

| HR field | Type | Notes |
|---|---|---|
| `productNumber` | string | Primary unique identifier |
| `title` | string | |
| `price` | number | Current selling price (incl. VAT) |
| `oldPrice` | number | Original/strikethrough price (incl. VAT). **Not `previousPrice`** — see naming note below |
| `priceExVat` | number | Current price excl. VAT |
| `oldPriceExVat` | number | Previous price excl. VAT |
| `url` | string | |
| `imgUrl` | string | Primary product image |
| `inStock` | boolean | |
| `hierarchies` | array | See hierarchies section below |
| `variantProductNumbers` | string[] | Product numbers of all variants |
| `brand` | string | |
| `description` | string | |
| `keywords` | string | Space-separated search terms |
| `ean` | string | EAN/barcode |
| `created` | Date | `new Date(dateString)` |

Only set a native field when the feed actually contains that value — don't set it to
an empty string or null just to fill the slot.

### `oldPrice`, not `previousPrice`

The strikethrough price is **one underlying HR data field** that carries two different
names depending on where the feed was configured:

| Feed generation | Where it's configured | Name used in the transform |
|---|---|---|
| **V2** — what this skill builds | customer-facing dashboard | **`oldPrice`** |
| V1 — legacy | internal Supervisor dashboard | `previousPrice` |

Same destination, different label on the input. Since this skill only ever produces V2
feeds, a transform here always emits `oldPrice`. Downstream it's `oldPrice` either way —
that's the name Liquid templates read (`product.oldPrice`) regardless of which generation
filled it.

(`priceExVat` / `oldPriceExVat` keep their names in both generations.)

### `description` is plain text — strip HTML, entities and BBCode

Always strip BBCode from `description`, together with HTML, entities and whitespace. This
is a team rule: it holds even when a V1 feed left the BBCode in.

1. Survey which tags occur first: run `/\[[^\[\]\n]{0,80}\]/g` over the raw descriptions.
2. Match known tag names only, so real bracketed text survives:
   - closing inline tags — `[/b]` `[/i]` `[/u]` `[/s]` `[/url]` — are removed with no space,
     because bold often ends mid-word;
   - opening inline tags — `[b]` `[i]` `[u]` `[s]` `[url=…]` — become a space, because an
     opening tag is never mid-word and often sits between sentences (`vatten[i]Detta`);
   - block tags — `[h1]`–`[h6]`, `[list]`, `[*]`, `[quote]`, `[img=…]`, `[br]`, `[center]` —
     become a space;
   - unknown bracketed text is left alone.

```js
function plainText(value) {
  return new DOMParser()
    .parseFromString(String(value ?? ''), 'text/html')
    .body.textContent
    .replace(/\[\/(?:b|i|u|s|url)\]/gi, '')
    .replace(/\[(?:b|i|u|s|url)(?:=[^\]]*)?\]/gi, ' ')
    .replace(/\[\/?(?:h[1-6]|list|\*|quote|img|br|center)(?:=[^\]]*)?\]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
```

Add a tag name to the matching list when the survey finds it; do not widen the pattern
to every bracket.

---

## Hierarchies

Hello Retail expects hierarchies as an **array of arrays**, where each inner array is
one category path from root to leaf:

```js
// Correct
hierarchies: [ ["Clothes", "Women", "Tops"], ["Sale"] ]
```

XML feeds parse hierarchies into a nested structure before the transform runs. The typical
parsed shape is:

```js
product.hierarchies = [{ hierarchy: [{ category: ["Clothes", "Women"] }] }]
```

Always use a double-loop to extract them, and filter out empty entries (PrestaShop feeds
include empty `<hierarchy>` tags):

```js
function getHierarchies() {
  if (!product.hierarchies) return undefined;
  var paths = [];
  ensureArray(product.hierarchies).forEach(function(item) {
    ensureArray(item.hierarchy).forEach(function(h) {
      var cats = ensureArray(h.category).filter(Boolean);
      if (cats.length > 0) paths.push(cats);
    });
  });
  return paths.length ? paths : undefined;
}
```

---

## extraData rules

- Values must be **plain strings** — no arrays, no objects, no JSON-encoded lists
- If something is a list, it belongs in `extraDataList`
- If something is a number, it belongs in `extraDataNumber`

### Clearing a value — `extraData` is merged, not replaced

Hello Retail **merges** `extraData` on each run rather than replacing it:

| What the transform emits | What HR stores |
|---|---|
| a value | the new value |
| an explicit `""` | **cleared** |
| key omitted, `null`, or `undefined` | **the previously imported value is kept** |

So for an optional field — one that can legitimately disappear from the source — returning
`null` is not enough. The key must be present with an empty string, or the product keeps a
stale value indefinitely:

```js
extraData: {
  deliveryTime: getDeliveryTime(product) || "",   // `|| ""` clears when the source value is gone
}
```

**Do not "clean up" a `|| ""` on an optional extraData field.** It is load-bearing. This
is the opposite of the native-field rule above: native fields should be left unset when
absent, `extraData` fields that can vanish need an explicit clear.

Corollary for debugging: because an omitted key preserves the old value, a broken mapping
can look fine on products that were imported while it still worked. Stale values are
evidence of nothing — always check a product that was (re)imported *after* the mapping
changed.

---

## One request or page by page?

Unless the user specifies otherwise, the platform decides:

| Platform | `requestType` | Settings |
|---|---|---|
| Shopify | `SINGLE_REQUEST` | No `pageBasedConfig`. `cacheBusting: true`, `allowDeltaRuns: true` |
| Wikinggruppen | `SINGLE_REQUEST` | No `pageBasedConfig`. `cacheBusting: true`, `allowDeltaRuns: false` |
| Magento 2, WooCommerce, PrestaShop | `PAGE_BASED` | The defaults below |
| SmartWeb | `PAGE_BASED` | `start` from `0`, `length` `100` instead of `page` and `pageSize` |
| Viskan | `PAGE_BASED` | First page and size parameter differ per version: `${CLAUDE_PLUGIN_ROOT}/docs/wiki/platforms/viskan/feeds.md` |

**Any other platform:** fetch the feed with and without the page parameters. If they change which
products come back, use `PAGE_BASED`. If the whole catalogue comes back either way, use
`SINGLE_REQUEST`.

The defaults for `PAGE_BASED`:

```json
requestType: "PAGE_BASED"
pageBasedConfig: {
  "pageVariable": "page",
  "pageInitialValue": 0,
  "sizeVariable": "pageSize",
  "sizeValue": 200
}
stopIfFewerThanExpected: true
stopIfMoreThanExpected: true
```

### Keep both page-size checks on, except where they are known to fail

`feeds_create` turns both on by default. Leave them on:

- **`stopIfMoreThanExpected`**: a page with more items than `sizeValue` aborts the run, and
  nothing is written.
- **`stopIfFewerThanExpected`**: a page with fewer items than `sizeValue` is treated as the last
  page. The run ends there and keeps what it has.

Turn one off only for a known problem:

| Platform | Turn off | Why |
|---|---|---|
| Viskan | both | Pages sometimes hold too few or too many items. |
| Magento 2 | `stopIfFewerThanExpected` | Pages come back short in the middle of the catalogue: 197, 196, 200, 199. With the check on, one feed would stop after 197 of 10194 products. |
| SmartWeb | `stopIfMoreThanExpected` | `length=100` counts master products, but the feed returns one item per variant, so a page can hold 354 items. |

**On any other platform**, compare the item count of the first few pages with `sizeValue` before
the feed is activated, if you can fetch them. If a page that is not the last one is short, turn
`stopIfFewerThanExpected` off: otherwise the run ends early, and with
`deleteProductsMissingFromFeed: true` it deletes every product after that page. If a page is too
long, first check that the page-size parameter has the right name, and turn
`stopIfMoreThanExpected` off only if it does. Tell the user which check you turned off and why.

---

## Running an INACTIVE feed writes to the live catalogue

`INACTIVE` only stops the schedule. A manual run — `feeds_run`, or the dashboard — is a real
full run whatever the state: it overwrites live product data, and with
`deleteProductsMissingFromFeed: true` it deletes every product the feed did not return, also
those from another feed that is still active.

- **To check a transform**, use the feed editor's test in the dashboard. It runs against the
  live feed and saves nothing.
- **Never call `feeds_run` on your own initiative.** Run a feed only when the user asks for that
  run or says yes to it. Before you ask, read the feed with `feeds_get` and say what the run
  will do: which website, that it writes to the live catalogue, and whether it deletes
  missing products.
- **If a feed was run by mistake**, `productData_getChanges` at the run's timestamp shows what
  changed. Another feed does not always put the data back by itself: when its download is
  unchanged, its next run writes nothing.

---

## Debugging an existing feed

### A green run does not mean the mapping worked

`state: DONE`, `itemsFailed: 0`, `itemsSkipped: 0` and `"Code finished successfully"` are
all reported for a run whose transform returned nothing useful for every product. A
silently-empty extraction is indistinguishable from a healthy import in the run metadata.

Never verify a mapping from run status. Verify with `productData_get` on named products and
read the actual field.

### Delta runs will not backfill a fix

With `allowDeltaRuns: true`, a run only reprocesses products the source reports as
changed. After changing a mapping, the rest of the catalogue keeps its old values until
each product happens to change. A mapping fix needs a **full run** to take effect
catalogue-wide.

### `feeds_getLatestRun` may not be the run you triggered

It returns the most recent run, which is frequently a scheduled `DELTA` that fired *after*
a manual full run. Use `feeds_listRuns` and look for `runType: "FULL"` to find the
one that actually backfilled. A full run is also visible by scale — hundreds or thousands
of `itemsUpdated` versus a handful.

### Re-read before every write

`feeds_update` replaces `transformationCode` whole, with no conflict warning. Pushing from
an earlier copy overwrites any edit someone made in the dashboard meanwhile.

- Call `feeds_get` immediately before every `feeds_update`, and build the edit on that
  fresh code. Or check `auditLog_getEntries` for `PRODUCT_FEED_CONFIG` entries since your
  last write.
- If someone else edited the transform, merge their edit into yours and say so.
- A lost edit can be restored from `internal_auditLog_getEntrySnapshots` (staff only, where
  the MCP has it).

### Ask before every update of an existing feed

A feed has no draft. `feeds_update` saves at once, and the next run of an ACTIVE feed uses the
new transform and settings on the live catalogue. So for every `feeds_update`:

1. Show the diff against the code and settings you just read with `feeds_get`: changed lines
   only, plus old → new for each changed setting.
2. Say whether the feed is ACTIVE, and so whether the change goes live at the next run.
3. Ask with `AskUserQuestion`, header `Push`, options *Update the feed* / *Don't update*,
   neither one recommended. No picker in the session → ask in prose. No answer → no update.
4. Write only after a yes to that diff. A changed diff is a new question.

### Order of operations for a mapping fix

1. Read the current transform with `feeds_get` — do not assume feeds of the same
   customer are identical. Shared helpers drift; diff them.
2. Fix the extraction **and** add/keep `|| ""` in the same edit. Adding `|| ""` on its own
   turns a silent miss into an active wipe of good data. Then get a yes for the diff
   (*Ask before every update of an existing feed*).
3. Get a full run done — on the user's yes, see *Running an INACTIVE feed writes to the live
   catalogue*, which applies to an ACTIVE feed's manual run too.
4. Confirm with `feeds_listRuns` that a `FULL` run completed after your edit.
5. Verify with `productData_get` — a product that was previously wrong, and a product that
   was previously right (to catch regressions).

### Reading the source payload

If the feed URL is an internal Hello Retail host (e.g. the Shopify `feed-helper`), you
cannot fetch it locally. Ask the operator or use the dashboard. Do not infer the payload
shape — nested structures like Shopify metaobjects are exactly where a guess goes wrong.

## Transform code style guide

The goal is code that a non-technical person can open, find the field they want to change,
and edit it without breaking anything.

### Structure

```
1. Guard clause        — return null if no product
2. Helpers block       — ensureArray, getAttributeValues, getHierarchies, etc.
                         "You should not need to edit these."
3. Field mapping       — the return statement, split into sections:
                         Core fields / extraData / extraDataNumber / extraDataList
```

### Rules

- **Helpers are small and named clearly** — `ensureArray`, `getAttributeValues`, `getFeatureValue`
- **Field access is direct** — `product.title`, not `getText(product['title'])`
- **One field per line** in the return object, aligned with spaces
- **Inline comments** only on fields that aren't self-explanatory: one short line, "doing X because Y". No comments restating what a field plainly does
- **`extraDataList` attributes section** includes a commented example so the next person
  knows how to add more
- **No loose `!= 0` tests** — `x != 0` is true when `x` is `null` or `undefined`. So
  `inStock: item.instock || item.can_be_ordered != 0` pins `inStock` true for every product
  where the field is missing, for instance on variant rows that do not carry it. Write a
  strict, explicit test: `Number(item.can_be_ordered) > 0`, or `!== undefined && …`
- **No spread operators**, no automapping, no dynamic key construction — *except* where a
  platform reference file ships a maintained default transform that uses them. Shopify's
  does, deliberately (see `references/shopify.md`). Hand-written mappings stay explicit.

### Template

```js
function transform(product) {

  if (!product) return null;


  // ─── Helpers ─────────────────────────────────────────────────────────────────
  // You should not need to edit these.

  function ensureArray(val) {
    if (Array.isArray(val)) return val;
    if (val !== undefined && val !== null) return [val];
    return [];
  }

  // [platform-specific helpers here — see reference files]

  function getHierarchies() {
    if (!product.hierarchies) return undefined;
    var paths = [];
    ensureArray(product.hierarchies).forEach(function(item) {
      ensureArray(item.hierarchy).forEach(function(h) {
        var cats = ensureArray(h.category).filter(Boolean);
        if (cats.length > 0) paths.push(cats);
      });
    });
    return paths.length ? paths : undefined;
  }


  // ─── Field mapping ────────────────────────────────────────────────────────────
  // Edit the values on the right-hand side to match your feed.
  //   Left side  = Hello Retail field name
  //   Right side = field from the feed  (product.FIELD_NAME)

  return {

    // ── Core fields ───────────────────────────────────────────────────────────
    productNumber:  product.FIELD,
    title:          product.FIELD,
    // ... etc

    // ── Extra text fields ─────────────────────────────────────────────────────
    // Available in recommendation templates as {{ extraData.fieldName }}
    extraData: { },

    // ── Extra numeric fields ──────────────────────────────────────────────────
    // Available in recommendation templates as {{ extraDataNumber.fieldName }}
    extraDataNumber: { },

    // ── Extra list fields ─────────────────────────────────────────────────────
    // Available in recommendation templates as {{ extraDataList.fieldName }}
    // Add lines here to expose variant attributes for filtering/personalisation.
    //
    // Example:
    //   color: getAttributeValues("Color"),
    extraDataList: { },

  };
}
```

---

## Platform reference files

Read the relevant file before writing transformation code:

- **WooCommerce** (`?feed=hello_retail_feed`) → `references/woocommerce.md`
- **PrestaShop** (`/modules/addwish/addwishfeed.php`, `/modules/addwish/productfeed.php`) → `references/prestashop.md`
- **Magento 2** (`/rest/V1/product-feed`) → `${CLAUDE_PLUGIN_ROOT}/docs/wiki/platforms/magento/README.md` — endpoints, `awext/info` attribute discovery, `extraAttributes`; no transform template here.
- **Shopify** (`feed-helper.addwish.com/shopify/V2/products.py`) → `references/shopify.md`
- **Viskan / Streamline** (v1 / v2 / v3 product feeds) → `${CLAUDE_PLUGIN_ROOT}/docs/wiki/platforms/viskan/feeds.md` — feed **parameters** only, no transform template. Read it before building: v3 takes `countryId` / `languageId` that Viskan or the customer has to provide, plus `splitByAttribute1` (`true` = each colour is its own product), `includeRelatedArticles` and `includeRootCategories`; **v3 pagination starts on page 1 while v1/v2 start on page 0**.
- **Starweb** → `${CLAUDE_PLUGIN_ROOT}/docs/wiki/platforms/starweb/feeds.md` — map `price` from the default price list's `activePriceExVat` plus VAT (`usedVatRate`), falling back to `specialPriceIncVat`; the page has the `getActivePrice` helper. `specialPriceIncVat` alone misses scheduled prices. Check which price list is the default (usually `1`).

If the platform is unknown, inspect the feed structure and infer the patterns from what
you see. Note what you inferred in one or two short lines at the top of the transform.
