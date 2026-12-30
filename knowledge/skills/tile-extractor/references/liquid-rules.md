# Liquid rules — the tile body, field by field

Read this before workflow step 8 of `../SKILL.md` (building the template). These rules are
cross-platform; the Output Rules in SKILL.md (verbatim markup, no CSS, no comments, tracking on ATC)
always apply on top of them. Platform-specific markup lives in `magento.md`, `shopify.md`,
`dandomain.md`, `centra.md` and the wiki pages they point to.

## LIQUID RULES — CRITICAL

### Formatting — every block tag on its own line

Every Liquid block tag that sits between HTML elements gets its own line: `{% if %}`, `{% elsif %}`,
`{% else %}`, `{% endif %}`, `{% unless %}`, `{% endunless %}`, `{% for %}`, `{% endfor %}` and
`{% continue %}`. The branch body is indented one level deeper than its tag, with a tab in Hello
Retail designs. Sibling elements (an `<input>` next to a `<button>`) get a line each. A condition
inside an attribute value stays inline: `class="x {% if a %}y{% endif %}"`.

Not this:

```liquid
<span class="card__price">{{ product.price | price }}</span>{% if product.isOnSale %}<span class="card__old">{{ product.oldPrice | price }}</span>{% endif %}</div>{% if product.extraData.hasVariants == "true" %}<a href="{{ product.url }}" class="card__btn">Choose variant</a>{% endif %}
```

But this:

```liquid
	<span class="card__price {% if product.isOnSale %}card__price--sale{% endif %}">{{ product.price | price }}</span>
	{% if product.isOnSale %}
		<span class="card__old">{{ product.oldPrice | price }}</span>
	{% endif %}
</div>
{% if product.extraData.hasVariants == "true" %}
	<a href="{{ product.url }}" class="card__btn">Choose variant</a>
{% else %}
	<div class="card__buy">
		<input class="card__qty" type="number" min="1" value="1">
		<button type="button" class="card__btn" onclick="hrq.push(['trackClick','{{ product.trackingCode }}'])">Add to cart</button>
	</div>
{% endif %}
```

- **Check the parent's `display` before splitting inline siblings.** A line break between two
  elements becomes a whitespace text node. It is harmless when the parent is flex or grid, or the
  elements are absolutely positioned. Between plain inline siblings, such as two spans in a price row
  that is not flex, it can add a visible space. There, trim it with `{%-` / `-%}` instead of putting
  the tags back on one line.
- **Never write `</img>`.** `<img>` is a void element. The stray closing tag reads as an unbalanced
  tag and breaks HTML formatters. Remove it wherever you find it, including the banner branch of an
  existing design, where removing it is the one sanctioned edit.

### Free-text feed fields — ask operator: raw or strip?

Feed text fields (`title`, `extraData.shortDescription`, any subtitle/description) routinely contain raw HTML from the source platform — WooCommerce short descriptions in particular ship `<p>…</p>` wrappers and inline `<a href>` links. Injected unfiltered, this corrupts the DOM: an `<a>` inside the tile's product-link `<a>` is illegal and the parser auto-closes the outer anchor, and a block `<p>` inside inline elements force-closes its ancestors. In a swiper / `loop: true` slider this cascades — slides nest inside each other and the trailing `<script>`/`<style>` get pulled into `.swiper-wrapper`, breaking the slider entirely.

Check first whether the field actually carries HTML: look for `<` in the `productData_get` value of
2–3 products. Plain text → no question, use the plain-text filter chain. HTML present → **ask the
operator** before choosing (running as a subagent: default to **strip** and list the choice under
OPEN QUESTIONS):

- **Render the HTML** (operator wants formatting preserved): `{{ product.extraData.shortDescription | rawHtml }}` — outputs the raw HTML as markup (`rawHtml` is the Hello Retail custom filter; there is no `raw` filter — the QA skills flag it as a FAIL). Only safe if the field is trusted and the element is not placed inside an existing `<a>`.

- **Strip the HTML** (operator wants plain text): `{{ product.extraData.shortDescription | strip_html | truncate: 80 | escape }}` — order matters: `strip_html` (remove tags) → `truncate` (limit length) → `escape`. The trailing `| escape` is required on **every** surface, recommendations included: `strip_html` also decodes HTML entities, and its result is output as-is, so encoded tags (`&lt;p&gt;`) come out as real `<p>` elements. Recommendation data arrives already escaped, so a field with HTML reaches the template in exactly that encoded form; without the `| escape`, its tags land in the page and an unclosed one swallows the box. After `strip_html` the value is decoded, so `| escape` escapes it once, not twice (tested 2026-12-11 on Search and Recommendations). Never drop it, and never rely on `strip_html` alone. When a field carries HTML on many products, the lasting fix is stripping the tags in the feed transform.

- **Attribute text** (`alt`, `aria-label`, `title` attributes) depends on the target surface
  (`${CLAUDE_PLUGIN_ROOT}/docs/wiki/cheat-sheets/liquid/general.md` → *Product data inside an HTML attribute*):
  - `target = search` or `pages`: `{{ product.title | escape }}`, with `| escape` as the last filter.
    Search and Pages share one foundation that outputs product data as-is, so a straight `"` in the
    data breaks out of `alt="{{ product.title }}"`.
  - `target = recom`: `{{ product.title }}` — never `| escape` on raw product data in a recom
    template, in attributes or in text. Recommendation data arrives already escaped (safe strings), so
    `| escape` escapes it twice: tested 2026-12-11, a title containing `14"` rendered as `14&quot;` on
    screen. The exception is a value that went through `strip_html`, which decodes it — that chain
    keeps its trailing `| escape` (*Strip the HTML* above).

- **Element text content** (`<h3>`, `<p>`, `<a>` text): `product.title` stays **unfiltered** — `{{ product.title }}`, no `| escape` — so special characters render as-is. This is a deliberate team convention (2026-07-21): titles are controlled feed data, and escaping them in text positions renders entities literally.

- **Never** leave a *description* field unfiltered — always either `| rawHtml` or `| strip_html | truncate | escape`, never a bare `{{ product.description }}`. (Titles in element text are the exception above; descriptions routinely contain real HTML and stay under this rule.)

- **`truncate: N`** — derive N from the native tile: count the characters of the longest description that still fits on the native tile's visible lines (or read the theme's `line-clamp`); 80 is only the default when nothing measurable exists.

### Native template syntax in the markup — `{{ }}`, `{% %}`, Alpine / Vue attributes

Hyvä (Magento + Alpine), Vue storefronts and some Shopify apps leave `x-data="{ open: false }"`,
`:class="{ active: isActive }"`, `@click="…"`, `v-if` or literal `{{ … }}` in the tile markup.
Hello Retail renders the template with Liquid first, so any `{{`, `{%` or `{#` in the markup is
parsed as Liquid and the tile breaks or renders empty; braces inside attribute values are the
usual carrier.

- Step 3b scans for them. For each hit decide: **runtime state the storefront's JS controls**
  (Alpine `x-*`, Vue `v-*`/`:`/`@`) — keep the attribute name (Rule 10) but ask whether the
  framework even runs inside the Hello Retail container. Alpine initialises new DOM only if the
  theme calls `Alpine.initTree()` on it; without that the attributes are inert and the
  framework-controlled element needs a static state (as with the loading-state normalisation in
  Rule 10). Note the choice under SHELL CSS NOTES / MISSING DATA. **Do not assume they are
  inert:** on a Hyvä storefront whose Alpine observes inserted DOM the components initialise and
  their handlers run (add-to-cart, wishlist), and a helper function that does not exist on the
  current page then logs an error per tile. Run the function scan of step 3b.
- **Escaping braces so Liquid ignores them is not documented for Hello Retail's engine.** The
  team believes the standard `{% raw %}` block does not work there, and the only known related
  construct is the `| rawHtml` *filter* (which unescapes HTML entities — a different thing).
  Do not ship an untested escape: keep the braces out of the template (static state, see above),
  flag the affected attributes under OPEN QUESTIONS, and let the operator test an escape on a
  draft design if they want the live binding. Record whatever the test shows in this section.

### Price — the number through `| price`, the currency from the product

**Read `${CLAUDE_PLUGIN_ROOT}/docs/wiki/cheat-sheets/liquid/price-formatting.md` before writing any price markup.** It is the one place the price rules live: the
price forms, separators and static text, the sale pair, the discount percentage, "from" prices and
ranges, and the price elements with no standard field (VAT pair, lowest price in 30 days, unit
price, B2B and member prices).

The rules that fail a build when missed:

- `{{ product.price | price }}` plus `{{ product.currency }}` or `{{ product.currency | currencySymbol }}`,
  `{{ product.price | priceWithCurrency: product.currency }}` (never the bare filter), or
  `{{ product.price | priceWithCurrencySymbol }}`. Pick the form that reproduces the
  customer's format; `../../search-qa/SKILL.md` grades on parity with the native tile, not on which
  filter was used.
- Never `| money`, never a hardcoded currency (`kr`, `€`, `$`), never `replace` / `remove` on a
  formatted price. A separator or decimal count that differs from the native tile is a
  website-settings question for the operator (MISSING DATA).
- The discount percentage is computed inside `{% if product.isOnSale %}` and nowhere else. `isOnSale`
  is true only when `price` is below `oldPrice`, so no extra `oldPrice > 0` guard.
- A "from" price or a price range uses the feed's minimum / maximum field when one exists; when it
  does not, render `product.price` with the native prefix word and add a MISSING DATA line.
- A price element with no feed field (→ *Price elements with no standard field*) is never invented:
  static fallback per Rule 6 where the page allows one, and a MISSING DATA line naming the field.

### Availability elements — customer-specific fields

None of these has a standard feed field. For each one the native tile shows: look for a matching
`extraData.*` key in the `productData_get` rows first; bind it if present; otherwise render the
element with a static fallback (Rule 6) and add a MISSING DATA line naming the field the feed team
should add. Never invent the value. The price elements of this kind (VAT pair, lowest price in
30 days, unit price, B2B and member prices) are in the price page above.

| Native element | Where the value usually is | Fallback / note |
| --- | --- | --- |
| Delivery / availability text ("1–3 dage", "In stock in 3 stores") | `extraData.<deliveryTime>` / `<stockStatus>` — normally in the feed | Static text copied from the most common native value + MISSING DATA; QA compares it character-exact |
| Low-stock count, pre-order, backorder | `extraData.*` flags, if any | Render only the states you can drive; list the rest under MISSING DATA |

### Sale block

The sale pair — old price and current price in the same form, gated on `product.isOnSale` — is in
`${CLAUDE_PLUGIN_ROOT}/docs/wiki/cheat-sheets/liquid/price-formatting.md` → *Sale pair*. The condition that gates it, and what to do when no sale product is live
on the survey day, are in *`isOnSale` drives the sale badge* below.

### Stock

```liquid
{% if product.inStock == false %}
  <span>Sold Out</span>
{% endif %}
```

### Labels & badges — copy them verbatim

Badges, ribbons, discount chips and stock labels are copied exactly like every other element: same
element, same classes, same inline style. Do not add computed padding or margins to them.

The Search overlay used to ship a universal reset (`.hr-overlay-search * { padding-inline-start: 0;
margin-block-start: 0; margin-block-end: 0 }`) that squashed copied badges, and this file once told
you to inline every badge's computed spacing as a workaround. The `search-developer` shell now
deletes that reset in every design, and Recom and Pages never had it — so the workaround is gone. If
a badge still looks squashed in the visual check, that is a shell-side rule to report under
SHELL CSS NOTES, never an inline style to add.

### Fixed texts — copied as they appear, label variables for a Recom in several languages

Static words inside the tile ("Add to cart", "Sold out", "From", a unit label, a delivery text)
are copied exactly as the surveyed page shows them, in that page's language — never translated by
hand, never taken from a list (Output Rule 16).

- `target = search` or `pages`: keep the words. One design serves one domain and language; when the
  design is copied to another market, the copy gets its translations.
- `target = recom`, one language: keep the words too.
- `target = recom`, several languages (the caller says so): every fixed text becomes a label variable,
  and the surveyed text goes under TEXT LABELS. `recom-developer` sets each label per language at the
  top of the design (`../../recom-developer/references/fixed-texts.md`).
- Never an `{% input %}` field for a tile text. The MCP cannot fill it in, so the button or badge
  stays empty until somebody does it by hand on every box.

```liquid
<button type="submit" class="product-card__add" onclick="hrq.push(['trackClick','{{ product.trackingCode }}'])">
  {{ add_to_cart_label }}
</button>
{% if product.inStock == false %}
  <span class="product-card__badge product-card__badge--soldout">{{ sold_out_label }}</span>
{% endif %}
```

Name labels in snake_case after the role (`add_to_cart_label`, `sold_out_label`, `from_label`), not
after the current wording, so the name stays right in every language. In the bind-by-table
flow these come from the diff snippet's `FIXED_TEXTS` setting (`survey-snippets.md` → MULTI-TILE
DIFF): each listed text becomes an `[INPUT:name]` token that the script turns into `{{ name }}`.

### JSON parse — ALWAYS `jsonParse`, NEVER `parse_json`

```liquid
{% for image in product.extraDataList.images %}
  {% assign img = image | jsonParse %}
  <img src="{{ img.src }}" alt="{{ img.alt | default: product.title }}">
{% endfor %}
```

### extraData booleans — ALWAYS string comparison

```liquid
{% if product.extraData.hasVariants == "true" %}
```

### Variant conditions — ALWAYS `extraData.hasVariants`

Every variant decision in the tile is gated on `product.extraData.hasVariants == "true"` /
`"false"`: "Choose variant" vs "Add to cart", a link vs a buy button, swatches, a "from" price.
Never infer variants from `variantProductNumbers.size` or a list length. What that list holds
depends on the feed: a single-variant product can carry its product id, its variant id and its SKU,
so a `size > 2` test marks every product as a variant product.

**Check the field exists before writing the condition.** Look for `extraData.hasVariants` in the
`productData_get` rows, and confirm both values occur across the sample, before any branch reads it.
When the feed does not map it, do not fall back silently: a condition on a missing field never
matches, and the tile renders one branch for every product. Stop and tell the operator. Ask them to
either map it (Shopify: `hasVariants: !product.has_only_default_variant`) or name the field they
want used instead. Running as a subagent, list it under OPEN QUESTIONS and MISSING DATA.

A platform page that documents a different gate for one specific block takes precedence for that
block, e.g. Magento swatches gate on the swatch data
(`${CLAUDE_PLUGIN_ROOT}/docs/wiki/platforms/magento/swatches.md`).

### Unique IDs — ALWAYS use productNumber

```liquid
id="form-{{ product.productNumber }}"
id="slider-{{ product.productNumber }}"
```

### Sibling/swatch swatches — first gets active class

```liquid
{% if product.extraDataList.images %}
  {% for image in product.extraDataList.images %}
    {% assign img = image | jsonParse %}
    <a href="{{ product.url }}"
       class="swatch{% if forloop.first %} active{% endif %}">
      <img src="{{ img.src }}" alt="{{ img.alt | default: product.title }}"
           width="64" height="64" loading="lazy">
    </a>
  {% endfor %}
{% endif %}
```

### Swatch overflow cap — hide past N, then the counter

When the theme caps the swatch strip, hide every swatch past the cap the way the theme does and
render its counter after the loop when the list is longer than the cap.

```liquid
{% for value in product.extraDataList.color %}
  <label class="swatch"{% if forloop.index > 4 %} hidden{% endif %} data-swatch="{{ value | downcase | escape }}">…</label>
{% endfor %}
{% if product.extraDataList.color.size > 4 %}
  <span class="swatch-more">+{{ product.extraDataList.color.size | minus: 4 }}</span>
{% endif %}
```

### Missing feed data — NEVER skip, use static fallback + flag in response text

If a tile element has no feed field, include the element with a static placeholder value and note it clearly in your response outside the code block. Never omit the element and never add a code comment.

### Locale-specific title — use `extraData.<localeTitle>` with fallback

```liquid
{% assign displayTitle = product.extraData.daTitle | default: product.title %}
```

### Locale-specific URL — use `extraData.longProductURL` with fallback

```liquid
{% assign productUrl = product.extraData.longProductURL | default: product.url %}
```

### `isOnSale` drives the sale badge; `priceLowered` only a separate outlet label

The sale badge, the strike-through price and the discount percentage all key on
`product.isOnSale` (team rule). `product.priceLowered` is a top-level flag some feeds set for
outlet / permanently reduced products — use it **only** when the native tile has a distinct
"Outlet" label next to, or instead of, the sale badge; never as a second sale condition.

```liquid
{% if product.priceLowered %}
  <span class="outlet-badge">Outlet</span>
{% endif %}
```

**When the feed sets `isOnSale` wrongly, flag it — never substitute a condition.** The survey's
feed probe (`survey-snippets.md`) can show the flag disagreeing with the shop: `false` on a
product whose category tile carries a struck-through price, or `true` on products without one.
That is a feed defect. The sale branch still keys on `product.isOnSale`, and the build raises a
**MISSING DATA** line for the feed owner naming the product and the two values seen
(`missing-data.md` → *`isOnSale` wrong*); the branch starts rendering the moment the feed is
corrected. What the build must **not** do is invent a replacement: not `oldPrice != price`
(on many feeds the two differ on products that are not on sale — tier prices, stale old prices,
inverted fields — and a badge gated on that pair lands on every one of them: field case
2026-10, WooCommerce, 9 badges in 252 results, 2 genuine), and not a markup test on
`priceHtml` either — a condition the feed does not define is a condition QA cannot verify.
An inverted price pair (`oldPrice` below `price`) goes on the same MISSING DATA line — the
template keeps the standard discount formula above and is not reworked around the defect.

**Build the sale branch even when no sale product is live.** A survey that finds no sale tile
today only says there was none at that hour (SKILL.md step 4). On a platform whose sale markup
is documented, copy that markup into the branch and report it as *built from platform markup,
unverified live*. WooCommerce (`${CLAUDE_PLUGIN_ROOT}/docs/wiki/platforms/woocommerce/README.md`
→ *Sale tile markup*):

```liquid
<li class="product … {% if product.isOnSale %} sale{% endif %} …">
  <a …>{% if product.isOnSale %}<span class="onsale">-{{ product.oldPrice | minus: product.price | times: 100.0 | divided_by: product.oldPrice | round }}%</span>{% endif %}<img …>
```

The shell restates the theme's `.price del`, `.price ins` and `.onsale` rules under the overlay
container (search-developer step 7) — the badge markup without those three rules renders unstyled.

### Image-based color swatches — `extraDataList.swatchIMG`

When `extraData.hasSwatchIMG == "true"`, the feed has parallel arrays for swatch images, URLs, and color names:

- `extraDataList.swatchIMG` — swatch image URLs (Occtoo CDN or similar)
- `extraDataList.swatchURL` — product URL with `#color=…` per swatch
- `extraDataList.groupedColors` — color name per swatch

Always use `forloop.index0` to index the parallel arrays:

```liquid
{% if product.extraData.hasSwatchIMG == "true" %}
  {% assign swatchImgs   = product.extraDataList.swatchIMG %}
  {% assign swatchUrls   = product.extraDataList.swatchURL %}
  {% assign swatchColors = product.extraDataList.groupedColors %}
  {% assign swatchCount  = swatchImgs | size %}
  <div class="swatch-strip">
    {% for swatchImg in swatchImgs %}
      {% assign idx        = forloop.index0 %}
      {% assign swatchUrl  = swatchUrls[idx] %}
      {% assign swatchName = swatchColors[idx] %}
      <a href="{{ swatchUrl | default: productUrl }}" title="{{ swatchName }}">
        <img src="{{ swatchImg }}" alt="{{ swatchName }}" loading="lazy">
      </a>
    {% endfor %}
  </div>
{% endif %}
```

**Field-captured: a strip of thumbnail images beside the product link** (CSS-in-JS shops; the strip is a sibling of the link in the grid cell, see `survey-snippets.md` → *Swatch / variant strip probe*):

- **Gate on the array, not the flag.** `extraData.hasSwatchIMG` is not set on every feed (it was absent on a shop whose rows carried all three arrays). Use `{% assign swatch_count = product.extraDataList.swatchIMG | size %}{% if swatch_count > 0 %}`; a single-colour product then shows one thumbnail, as the shop does.
- **Derive the thumbnail from the feed image** when the shop's own thumbnail is a suffix or path variant of it (`…/originals/…-original.jpg` → `…/images/…-thumb.jpg`): `{{ img | replace: '/originals/', '/images/' | replace: '-original.jpg', '-thumb.jpg' }}`. Check one derived URL against the src the shop renders before relying on it.
- **The tile root becomes the cell wrapper** that holds the link and the strip, so the strip stays a sibling. If the design's cell already carries the shop's wrapper class as a cell-level hook, scope any wrapper rule to `.hr-search-overlay-product > .<wrapper>` — a bare class rule also hits the cell and breaks its flex fill.
- **Do not decide "current colour" with `==` in Liquid.** Comparing `swatchURL[i]` with `product.url` returned false even when both printed identically (also after `| append: ""`). Mark the current swatch in the init JS after each render instead (`../../search-developer/references/tile-interactivity-js.md` → *Current-colour swatch*).
- **The shop's global CSS is on the page.** Emotion/styled sheets are injected unscoped, so a rule such as `.css-… svg { transform: rotate(180deg) }` hits any element you give the same class. Re-use hashed classes only with an explicit override for every property you care about (arrow direction, `hidden` state) and read the computed style, not the source.

### Colour swatches from hex values or colour names (no swatch images)

When the native tile renders colour dots from hex values rather than images, and the feed has no
`swatchIMG`, bind the hex as an inline style on the swatch element (the same element the native
tile uses — Rule 9/10). The hex normally comes from an `extraDataList.*` array parallel to
`groupedColors`; a colour *name* alone cannot be rendered as a colour — render the name as `title`
and add a MISSING DATA line asking for hex values.

```liquid
{% for hex in product.extraDataList.colorHex %}
  {% assign idx = forloop.index0 %}
  <span class="swatch" style="background-color: {{ hex }};" title="{{ product.extraDataList.groupedColors[idx] }}"></span>
{% endfor %}
```

A "+3 colours" counter is `{{ product.extraDataList.groupedColors | size | minus: N }}` where N is
the number of swatches the native tile shows before collapsing.

### Hover/alt image — `extraData.altImage`

```liquid
{% if product.extraData.altImage != blank %}
  <img class="tile-alt-img"
       src="{{ product.extraData.altImage }}"
       alt="{{ displayTitle }}"
       loading="lazy">
{% endif %}
```

JS to swap main image on swatch hover (add to the JavaScript output):

```javascript
document.querySelectorAll(".tile-root").forEach(function (card) {
  var mainImg = card.querySelector(".tile-main-img");
  if (!mainImg) return;
  var originalSrc = mainImg.src;
  card.querySelectorAll(".swatch-strip a").forEach(function (swatch) {
    swatch.addEventListener("mouseenter", function () {
      var swatchImg = swatch.querySelector("img");
      if (swatchImg) mainImg.src = swatchImg.src;
    });
    swatch.addEventListener("mouseleave", function () {
      mainImg.src = originalSrc;
    });
  });
});
```

### Swatch-slider strips — two verified gotchas

When the swatch strip is a scrollable slider (overflow strip + prev/next arrow buttons):

1. **Chrome smooth-scroll no-op.** A strip with CSS `scroll-behavior: smooth` **and**
   `overflow-x: hidden` silently ignores `scrollBy`/`scrollTo`/`scrollLeft` assignment in Chrome —
   the arrows look wired but nothing moves. Set `strip.style.scrollBehavior = "auto"` at bind time
   and animate with a small rAF ease (~300ms) to keep the native smooth feel.
2. **No-JS preview fallback.** The HR dashboard preview renders the template + styles but runs
   NO init JS — arrows revealed only by JS look "missing" to a CSM reviewing there. Give the
   forward arrow a CSS-only default, e.g. show it when the strip has more swatches than fit:
   `.strip:has(> a:nth-child(7)) ~ button.next { display: flex; }` — the runtime JS then takes
   over (inline `style.display` wins) and manages both arrows by real overflow + scroll position.
