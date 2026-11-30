---
source: field
verified: 2026-11-25
---

# Moving an existing customer to a new platform

What to do on the Hello Retail side when a live customer rebuilds their shop on another platform,
for example from Shopify to Magento 2. It applies to any and all platforms, but is written mainly
for a move between two different platforms. An upgrade within one platform family, such as
Magento 1 to Magento 2 or Viskan S1/S2 to S3, may keep the product URLs, which makes Option 1
simpler: see the note on unchanged URLs under Option 1. Check with the customer or their
developers beforehand whether the product URLs will change.

There are two ways to handle the switch. They share the same preparation and only differ from
launch day on:

| | [Option 1 — move the products to the new URLs](#option-1--move-the-products-to-the-new-urls) | [Option 2 — promote the staging website](#option-2--promote-the-staging-website) |
|---|---|---|
| Product history (bought together, alternatives, view and buy scores) | Kept | Lost: every product starts over |
| Shopper data (purchases, preferences) | Kept | Lost: it points at products that no longer exist |
| Agreement | Unchanged | The CSM changes it to the new domains |
| Requires | The old product URLs redirect to the new ones with **HTTP 301** | Nothing extra |
| Effort | More: a crawl, then a feed run, timed around the launch | Less |

Option 1 is the better result. Option 2 is quicker and is often good enough, for example when the
catalogue or the product URLs change so much that little history would carry over anyway.

---

## Preparation (both options)

1. **Create a staging website in Hello Retail** for the new platform's staging domain.
2. **Configure its solutions like production**: Search, Recommendations, Pages and the rest, as far
   as the new platform allows and unless the customer has agreed on changes. The product tile,
   add-to-cart and selectors are platform-specific, so expect to rebuild them rather than copy
   them.
3. **Agree the launch date and time** with the customer or their agency. Both options have steps
   that must happen at the moment of the switch.

---

## Option 1 — move the products to the new URLs

Keeps the products themselves, so the data attached to them survives: product relations (bought
together, alternatives), scores, and what each shopper has bought or shown interest in.

**Only works when every old product URL redirects to its new URL with HTTP 301.** Check a sample
of old URLs on the new site before launch day. Without the redirects, the crawl in step 4 cannot
link an old product to its new URL.

> **When the product URLs stay the same:** sometimes the new platform keeps every product URL
> exactly as it was. This is rare between different platforms, and more likely on an upgrade within
> one platform family. There is then nothing to redirect or crawl: skip the 301 check and steps 3
> and 4, and go straight from step 2 to step 5. The new feed matches the existing products by their
> unchanged URLs. Compare a sample of product URLs from the new feed with the live products first,
> so you know they really are identical.

### Before launch

1. **Set up the new platform's feeds on the production website, inactive.** Build them against the
   staging site, then point them at the production domain. Do not run them: a manual run of an
   inactive feed still writes to the live website.

### At launch

2. **Set the production website's current product feeds to inactive**, so the old platform's feed
   does not overwrite products after the switch.
3. **Set the website crawler's URL selector to one that returns the new product URL**, such as the
   canonical link (`link[rel="canonical"]`) or `og:url`. Open a few product pages on the new site
   first and check which of the two holds the new URL.
4. **Start a new crawl job.** The crawler visits every known product URL, follows the 301 to the
   new page and stores the new URL on the existing product. The product keeps its history; only
   its URL changes.
5. **When the crawl has finished, activate and run the new product feed**, then the other new
   feeds. The feed now matches the products by their new URLs and updates them in place, instead
   of deleting the old products and creating new ones.

### After launch

6. **Archive what is no longer used**: the old platform's feeds, and any Search, Recommendations or
   Pages configurations the new setup has replaced.

---

## Option 2 — promote the staging website

The staging website becomes the production website. Every product is created again on it, so
product relations, scores and shopper data start from zero.

The staging website is not in the customer's agreement, so **it will not work when switched from
Test to Production** until the agreement includes its domain. Tell the CSM as soon as you choose
this option, so the new agreement is ready for the customer to sign when the new site goes live.

### At launch

1. **Point the staging website's feeds at the production URLs** of the new site.
2. **Ask the CSM to change the agreement** to the new domains instead of the old ones.

### After the agreement is signed

3. **Switch the staging website from Test to Production**, and deactivate the old website.
4. **Tell the customer** that recommendations, search ranking and Pages score sorting start over,
   and take some time to build up again.

---

## Related

- [Viskan — Moving an existing customer to NG](./viskan/ng-migration.md): a migration within one
  platform where every product URL changes.
- [Ecommerce platforms](./ecommerce-platforms.md): install notes for the new platform.
- [Plugin info endpoints](./plugin-info-endpoints.md): check these before setting up feeds on
  Magento 2, WooCommerce or PrestaShop.
