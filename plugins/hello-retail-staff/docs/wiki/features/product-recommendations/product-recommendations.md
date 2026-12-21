---
source: public-docs
verified: 2026-09-15
---

# Product Recommendations

## What it is

AI-driven product recommendation widgets that appear across the customer journey — frontpage, category page, product page, cart, 404 page, the "no search results" page, landing pages, upsell (a box that loads when the add-to-cart button is clicked) and inside emails.

## How customers add recommendations

Customers control **where** recommendations appear by inserting a `<div>` element into their HTML at the desired placement. Hello Retail's JS renders into that div. For details, see ["How to Add Product Recommendations to your Webshop"](https://support.helloretail.com/general-setup/how-to-add-product-recommendations-to-your-webshop/).

## Recommendation strategies

Hello Retail ships best-practice algorithms and supports **customizable strategies** combining multiple steps:

- The fifteen steps: Alternatives · Bought together · Manual product selection · Related products · Retargeted products · Top products · Search · Recently bought · Current cart contents · Most bought · Most viewed · Products viewed together · Products bought together · Random products · Recently created.
- Steps are chained into a customisable strategy: each step can exclude its results from later steps, feed later steps as related products, cap its count (0 = no limit), restrict to offers, and carry its own filters ("Customizable Recommendation Strategy Steps").

The algorithm list is in ["Recommendation Strategies"](https://support.helloretail.com/product-recommendations/recommendation-strategies/); ["Different Types of Product Recommendations"](https://support.helloretail.com/product-recommendations/different-types-of-product-recommendations/) is organised by page (front page, product, category, cart, 404, no-results page, landing pages, upsell) and says which boxes belong where.

## Recommendation surfaces (review checklists exist for each)

- Frontpage
- 404 page
- Category page
- Product page
- Upsell modal
- Cart page

Each has its own "Review …" article in the General Setup → Review and Testing category — use them during launch QA.

## Configuration concepts

| Concept | What it controls |
| --- | --- |
| **Recommendation box** | A configurable widget instance bound to a div on the customer's site. |
| **Strategy** | The algorithm and steps used to pick products. |
| **Filters** | Global Hierarchies, Global Brand Filters, Global Price Filters — apply across all recommendations. |
| **Fixed products** | Force specific products into a recommendation slot. |
| **Pinned products** | Pin a product to a position globally. |
| **Titles** | Customizable per-box title. |
| **Load order** | Control the order recommendation boxes load on a page — see [Load order](#load-order). |
| **Page-level de-duplication** | A product URL appears in at most one box per page — see [One product per page](#one-product-per-page-across-all-boxes). |
| **CLS / "jumping recs"** | Specific guides exist for fixing layout shift issues caused by recommendations loading in. |

## One product per page, across all boxes

*(Field knowledge — not in the public docs.)*

In a standard JS setup, de-duplication of recommended products is **global to the page, not per
box**. If a page carries several recommendation boxes, any given product URL is placed in only one of
them — it will not be repeated by another box on that same page. **The first box that renders wins**;
the boxes that render after it skip any product the earlier ones already used.

The consequence customers run into: **a box cannot be duplicated to show the same content twice on
one page.** A request such as "put the same 'Bought together' row both above and below the fold, with
the same products" cannot be satisfied by adding a second Hello Retail box — the second box will not
return the products the first one already used, and there is no per-box setting that opts out.

What to do instead:

- Keep one box and solve the second placement in the theme — clone or move the rendered markup with
  CSS/JS, or make the existing box `position: sticky` — rather than configuring a second box.
- If the second placement is allowed to differ, give it its own strategy and set the expectation that
  the two rows will not match.

This is also worth checking when a box renders short or empty **only on pages that carry several
boxes**: the products it would have shown may already be taken by a box that rendered before it.
Check **Load order** and rule this out before digging into the strategy or the feed.

## Load order

*(Field knowledge — not in the public docs.)*

A box's load order (`priority` in the MCP, 1 loads first) decides which box on a page picks its
products first — with [one product per page](#one-product-per-page-across-all-boxes), the box that
loads first gets the first choice. It is about product allocation, not the box's position on the page.

The team's usual values:

| Box | Load order |
|---|---|
| Retargeted (products the visitor has looked at) | **1**, so it loads first and gets the visitor's retargeted products before other boxes take them |
| Every other type | **4 or 5**, depending on the kind of recommendation |

A box drafted from a best-practice algorithm may get a fitting value, but a box drafted from scratch
gets **5** — so a new Retargeted box has to be set to 1 by hand, or it competes on equal terms with
the page's other boxes. Two Retargeted boxes on one page compete for the same products: whichever
loads first takes them, so give them different values on purpose.

**Give every recom on a page its own load order.** Recoms that share a value load in no fixed
order: box A loads first some of the time and box B the rest, so which products each shows changes
from visit to visit — an unintended side effect that also makes debugging harder.

The operator or the customer can change any box's load order at any time in the dashboard.

## Filters on a box

Filters sit under a box's **Recommendation Strategy → Add filter** and take three parts: field, operator, value. A *global* filter applies to every step in that box's strategy (this is what the KB's "Global Hierarchies / Brand / Price Filters" articles describe); a *source* filter applies to a single step. Fields: hierarchies ("matches any of" / "matches none of"), brand ("match" / "does not match"), price (matches / does not match / greater than / less than) and any other product field.

Price filters accept static thresholds or dynamic values: `$price` (the viewed product's price), `$user.avgPrice` (the visitor's historical average) and `$price|freeShipping:<threshold>,<buffer>` for cart/checkout boxes.

There is no account-wide filter — a rule such as "never show products under €5" has to be set on every box.

## When a box shows the wrong products

The first suspect is the **strategy on the box, not the data behind it**. A box shows what its
strategy steps select, and the usual finding on these tickets is that it is selecting exactly what
it was configured to select — the configuration just isn't what the customer assumed.

**"Popular" is not a strategy.** Top products, Most bought and Most viewed are three separate steps
in the fifteen above, and a box's title is free text set independently of them — a box titled
"Popular products" / "Populære produkter" tells you nothing about which step it runs. A customer who
says popular *must* mean the items they sell most of is describing **Most bought**; a box that
disappoints them is often on Top products or Most viewed. Read "Recommendation Strategies" for what
each step actually selects rather than inferring it from the box name.

**An empty Top products step is not a sales problem.** Top products ranks by Hello Retail's internal
popularity score, which combines purchases, clicks and views. The ranking is relative: a product
that has never been bought or clicked is still a valid candidate, and on a catalogue where every
product is new and scores 0, all products are equally valid. So Top products fills a box on a new
site or for a new product. When a step that has products to draw from comes back empty, its own
filters plus the box's global filters matched nothing. Read them, and check that the product in
context has a value for every `$field` expression they use.

Work it in this order:

1. **Strategy steps** — which steps, in what order, with what caps. This is the answer most of the time.
2. **Filters, fixed and pinned products** — a global or per-step filter narrowing the pool (brand,
   hierarchy, price), or fixed/pinned products occupying slots before the strategy fills the rest.
3. **Feed** — a product missing, out of stock or mis-categorised in the catalogue cannot be
   recommended whatever the strategy says.
4. **Design** — only once the *right* products are being selected. A tile bound to the wrong field is
   a design problem; the wrong products in the box is not.

**Steps 1 and 2 are reachable through the MCP.** `recoms_getAlgorithm` returns the ordered strategy
steps, the global filters, the product count and whether the steps are still a stock best-practice
algorithm; `recoms_updateAlgorithm` writes them back, auto-drafting the box for an operator to
publish. `recoms_list` gives the key, name, page type, state and design — so treat `name` and `type`
as labels, not as a read of the setting, and read the algorithm instead of inferring it from the
box's title. (The `support-debugging` skill, in the `hello-retail-staff` plugin, keeps an MCP capability matrix
with the current tool surface.)

## Integrations specific to Recommendations

- **Sleeknote integration** — show Hello Retail recommendations inside Sleeknote popups.
- **Recommendations in emails** — see [Newsletter Content](../newsletter-content/newsletter-content.md) and the "How to Integrate Recommendations into your Newsletters" article.

## D&TS notes

- The **divs go on the customer's template** — coordinate with their developer. For most platforms there are extensions that do this automatically, but custom themes need manual placement.
- **Improve CLS** — for performance-sensitive customers, follow the CLS guide and the "How to fix jumping recommendations" article so Lighthouse doesn't drop.
- **New customers with no order history** — Product Intelligence gives first-time visitors correlation-based results from day 1; store-level accuracy and confidence improve after the first week of live traffic.
- **Manage the price of recommended products** — the KB article of that name is about price *filters* on a box (static thresholds, `$price` relative to the viewed product, `$user.avgPrice`, `$price|freeShipping:<threshold>,<buffer>` for cart/checkout boxes), not about the displayed price. Displayed-price problems (VAT, currency) are a feed matter — check the feed's price fields.

## Key support articles

- [Introduction to Product Recommendations](https://support.helloretail.com/product-recommendations/introduction-to-product-recommendations/)
- [Getting Started with Product Recommendations](https://support.helloretail.com/product-recommendations/getting-started-with-product-recommendations/)
- [How to create your own Product Recommendations](https://support.helloretail.com/product-recommendations/how-to-create-your-own-product-recommendations/)
- [Recommendation Strategies](https://support.helloretail.com/product-recommendations/recommendation-strategies/)
- [Upsell recommendations](https://support.helloretail.com/product-recommendations/upsell-recommendations/)
- [Different Types of Product Recommendations](https://support.helloretail.com/product-recommendations/different-types-of-product-recommendations/)
- [How to edit a Product Recommendation box](https://support.helloretail.com/product-recommendations/how-to-edit-a-product-recommendation-box/)
- [How to Edit Titles on Product Recommendations](https://support.helloretail.com/product-recommendations/how-to-edit-titles-on-product-recommendations/)
- [How To Add Fixed Products](https://support.helloretail.com/product-recommendations/how-to-add-fixed-products-in-product-recommendations/)
- [Improve CLS score](https://support.helloretail.com/product-recommendations/improve-cls-score/)
- [How to fix jumping recommendations](https://support.helloretail.com/product-recommendations/how-to-fix-jumping-recommendations/)
- [How to Setup Load Order](https://support.helloretail.com/product-recommendations/how-to-setup-load-order/)
- [Customizable Recommendation Strategy Steps](https://support.helloretail.com/product-recommendations/customizable-recommendation-strategy-steps/)
- Global Filters: [Hierarchies](https://support.helloretail.com/product-recommendations/how-to-addremove-global-hierarchies-filters-for-recommendations/) · [Brands](https://support.helloretail.com/product-recommendations/how-to-addremove-global-brand-filters-for-recommendations/) · [Price](https://support.helloretail.com/product-recommendations/how-to-edit-global-price-filters-for-recommendations/)
- [Sleeknote integration](https://support.helloretail.com/product-recommendations/sleeknote-integration/)
- [Pinned Products](https://support.helloretail.com/general-setup/pinned-products/)
- [Product Recommendations — Filters](https://support.helloretail.com/general-setup/product-recommendations-filters/)
- [Product Lookup](https://support.helloretail.com/general-setup/product-lookup/)

## Developer documentation

- [Recommendations SDK](https://developer.helloretail.com/sdk/recoms/)
- Full developer reference: [developer.helloretail.com](https://developer.helloretail.com/)

## Sources

- [helloretail.com/en/product-recommendations](https://helloretail.com/en/product-recommendations/)
- [support.helloretail.com/product-recommendations](https://support.helloretail.com/product-recommendations/)
