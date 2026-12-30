# Pages code pass — read the design and the page settings

Read-only. Needs a `website-uuid` and the `hello-retail` MCP. Without them, write "Code pass: not
run — no website-uuid / no MCP" under the report's Summary and put these items on the operator's
manual list.

Run it before the crawl, so its findings tell you what to click. It does not replace the rendered
pass: a design that reads correctly can still render wrong.

## 1. Read

1. `pages_listConfigs` — every page config with its `state`, `designKey` and `liveVersionExists`.
   In scope: every config that is not archived. API-based Pages: skip section 2, run section 3.
2. For each **different** `designKey` in scope: `pages_getDesign`, `pages_getDesignFilters`,
   `pages_getDesignSorting`. Pages designs belong to the company, so several page configs, and
   several of the company's websites, can use the same one. Read and grade each design once.
3. For each config in scope: `pages_getConfig`, `pages_getConfigProductFilters`,
   `pages_getConfigProductBoosts`, and `pages_getConfigUrlOverrides` when `urlOverrideCount` is
   above 0.
4. `dataFields_getProductFields` once — which fields exist and which are indexed.

A design is tens of KB and spills to a file. Save each field to its own file and search those; never
read the whole design:

```bash
node -e '
const fs = require("fs"), d = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
fs.writeFileSync("pages.liquid", d.templateHtml);
fs.writeFileSync("pages.js", d.templateJs);
fs.writeFileSync("pages.css", d.templateCss);
' <spilled>
wc -c pages.liquid pages.js pages.css
```

A file of 0 bytes means the read failed, not that the design is clean: every search below would then
find nothing and look like a PASS. Fix the read first.

**Which version did you read?** The tools return the draft when there is one. A config in `DRAFT`
with `liveVersionExists: true` means visitors still get the earlier version, so say in the report
that the code findings are about the draft.

Every code finding names the design, the field and the line, and quotes the line.

## 2. The design

- [ ] **CSS in the markup field** — `grep -n -i '<style' pages.liquid` prints nothing. Any hit → FAIL,
      with the fix "move the rules into `templateCss`" (`../../pages-developer/SKILL.md` step 6). It
      renders, so no screenshot shows it, but the next build edits `templateCss` and never sees those
      rules. Grade it from the design, not from `<style>` elements on the page, which can also carry
      the design's own stylesheet.
- [ ] **Product clicks are tracked** — `grep -n 'fix_links' pages.js`. The base design calls
      `_.util.fix_links(content, 'pa')` inside `insert_results`, which runs for the first batch and
      for every later one. Missing, or not reached by the products added on scroll, "load more", a new
      page or a filter → FAIL.
- [ ] **Buy buttons are tracked** — a buy / add-to-cart button in the tile pushes
      `hrq.push(['trackClick', …])`. Missing → FAIL. "Choose variant", "view" and sold-out buttons
      are ordinary links that `fix_links` covers: never flag those. The base tile has no buy button →
      N/A.
- [ ] **Buttons work on products added later** — whatever connects add-to-cart, swatches or wishlist
      runs after every `insert_results`, or listens on the container. Connected only once → FAIL, and
      confirm it in the crawl by clicking a button in the second batch.
- [ ] **Shopify cart id** (Shopify only) — add-to-cart sends `{{ product.extraData.id }}`, not the
      first or last `variantProductNumbers` → otherwise FAIL.
- [ ] **Texts are in the shop's language** — read every `{# text … #}` default in `pages.liquid`. The
      base ships English: `Products`, `Product`, `Filters`, `Sort by`, `Clear all`. Any of them left in
      a shop in another language → FAIL. Also check fixed strings in `pages.js`.
- [ ] **Price filter currency** — `range_filter_currency` in `pages.css` is `€` until someone changes
      it, and `range_filter_currency_position` is `before`. Both must match how the shop writes its
      prices. Wrong and a price filter is offered → FAIL; no price filter → NOTE.
- [ ] **Search-engine data is intact** — the tile keeps its schema.org block: the `itemscope` on the
      wrapper, the `<meta itemprop=…>` tags and the `itemprop="offers"` part. Removed → FAIL
      (`../../pages-developer/SKILL.md` step 3).
- [ ] **Prices and Liquid** — the Liquid, price-format, `strip_html` and variant-condition items under
      *Code QA* in `../../search-qa/SKILL.md` apply to `pages.liquid` as they stand, with the
      same false alarms to avoid.
- [ ] **Banners** — only when Retail Media is sold: `retailmedia-qa` checks the `isBanner` branch.
      Otherwise a leftover `BANNER_SIZE_NAME_PLACEHOLDER` is normal → do not flag.

## 3. The settings

- [ ] **Filters** — every filter in `pages_getDesignFilters` is a field that exists and is indexed
      (`dataFields_getProductFields`); a field that is not indexed gives an empty filter → FAIL. The
      list and its order match the card, or the shop's own filters when the card is silent.
- [ ] **Sorting** — the same for `pages_getDesignSorting`. Filters or sorting switched off while the
      card asks for them → FAIL.
- [ ] **Which products the page selects** — `pages_getConfigProductFilters`: the fields exist and are
      indexed, and an INPUT filter has a matching value in the page's embed (`data-filters` on the
      container). A filter whose value the embed never sends → FAIL, and it explains an empty page.
- [ ] **Out of stock** — `showOutOfStockProducts` in `pages_getConfig` matches the card or the
      operator's answer. Neither says → report the value as a NOTE.
- [ ] **Variants** — `filteredByGroupingKey` in `pages_getConfig` fits the operator's answer about
      which variants a tile shows.
- [ ] **Boosts** — list what `pages_getConfigProductBoosts` returns. The usual personalized boosts are
      `product.hierarchy` = `2` and `product.brand` = `2`; other values, or none, with nothing in the
      card about it → WARN with the actual values. A boost on a field that is empty in the catalogue
      (`productData_get`) has no effect → WARN.
- [ ] **Pages with their own products** — list the addresses `pages_getConfigUrlOverrides` returns. On
      those pages the order differs on purpose: never report it as a wrong order in the crawl.
