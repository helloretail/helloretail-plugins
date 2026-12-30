# Shell structure — variants, template edit-scope & `resultStyles` edits

This is the structural shell the tile body slots into. The product card itself comes from `tile-extractor` (the `{{ TILE_BODY }}` slot); everything here is the search overlay that wraps it.

**Scope of this file — two things:**

1. **Which shell to build & where the tile goes** — picking the variant (`desktop-overlay` / `desktop-embedded` / `mobile-overlay`) and the `resultTemplate` edit-scope (the `{{ TILE_BODY }}` slot in the non-banner branch; the banner branch is off-limits).
2. **The sanctioned `resultStyles` (CSS) edits** — the *only* CSS changes this skill makes, all here so they live in one place:
   - **Parent scope** — mirror the tile's parent / ancestor hook classes onto `hr-products-container`, and its cell-level hook classes onto the `hr-search-overlay-product` cell (scope classes only); copy `body.`/`#id`-scoped rules a hook class can't satisfy, rescoped.
   - **Tile fill** — size the reproduced tile to its grid cell: `flex: 1 1 0; width: 100%; height: 100%` plus the native `text-align`, on `.hr-search-overlay-product > *`, all four together; the image guard only when the rendered pair shows the image overflowing the cell.
   - **Tile width** — match `product_tile_width` to the native tile's rendered width.
   - **Tile text-alignment** — set the native tile's surveyed alignment on the tile-fill rule when it isn't centered; never a base-rule deletion, never `.hr-search-overlay-product-link`-scoped.
   - **Remove the reset block** — delete the overlay's universal reset (temporary, until base removal), and add its companion content-heading rule (`.hr-overlay-search .hr-results .hr-content .hr-title { margin: 0; }`) in the same edit.
   - **Gutter padding** — strip the tile root's grid-gutter padding when it isn't a real card.
   - **Fixed-column grid override** — when the native page uses fixed column counts (products-container only).
   - **Page-dependent restatements** — the category-page values of rules keyed on a page-type body class, and of stylesheets the category page loads but other page types do not, copied and scoped under `.hr-overlay-search` (the tile skill's `page-dependent:` lines; checked in Step 17b).
   - **The copy of the customer's own rules** — only on a proven non-global-CSS shop, after the operator said the customer cannot make the CSS global: appended verbatim, never a reconstruction.
   - **Open-state header rule (embedded, Step 7b)** — `body.hr-search-disable-scroll > <header wrapper> { z-index: <overlay_z_index + 1>; }`, `position: relative` only if the wrapper is static, `filter: none` only if blur is on.
   - **Inert page behind the panel (embedded, Step 7b)** — the one `initializationCode` addition listed here: `set_page_inert()`, called on open and on close, so the content the panel covers leaves the keyboard and screen-reader order while the header and the shop's message region stay active.
   - **Layout-option recipes** — `references/layout-options.md`: filters in the left column, sticky filter bar / column, separate column scroll, filter-chip widths, result count in the headline, "show more" for filter groups / options with inline option search, mobile buttons in the input row. Each **only when the operator asked for it** (L1 and ML5b are the Liquid moves, approved first; L7/L8 JS is called from the single render hook after `sortFilters();`).
   - **Overlay z-index** — set `overlay_z_index` below the site header's stacking context so the header/menus stay on top.
   - **Initial-content grid override** — when the native tile is wide and initial content is set to 8 products, force 4 per row (`.hr-products.initialcontent .hr-products-container { grid-template-columns: repeat(4, minmax(0, 1fr)) }`). Details: `references/search-data-config.md` (Step 13d).
   - **Grid tracks** — when the tile has non-wrapping text, `minmax(0, 1fr)` columns and `min-width: 0` on the grid cell so the columns cannot outgrow the viewport (both desktop and mobile).
   - **Typography match (opt-in, core-intake Q4)** — when the operator wants the search's headings/text in the site's fonts, one scoped block per variant with the *measured* deltas on section headings and results/content text only. Never the tile, never filter chrome, never a font load. Details: `references/branding-and-header.md` → *Typography*.

> **These sanctioned edits are the complete list.** Beyond them, CSS follows the general rule: change the value in the base rule that already styles the element, or add a rule in the section it belongs to. Never rewrite, reformat, reorder, or delete base rules, and leave `search.liquid` / `search.js` outside your slots alone — most of `search.css` styles chrome (filters, dropdowns, filter counts, range slider, sorting, header, content column, close, animations) that isn't rendered while you build, so a rework destroys it invisibly. If the design can't be reached that way, ask the operator for approval before touching the foundation (the `Foundation` gate in SKILL.md — an `AskUserQuestion` with no option recommended). → `${CLAUDE_PLUGIN_ROOT}/docs/wiki/base-templates/foundation-rules.md`

These are config tokens / CSS rules in `resultStyles`, not `search.js` wiring. For `search.js` selectors (`trigger_selector`, `placement_selector`) see `references/selectors.md`; for the overlay header look-and-feel see `references/branding-and-header.md`.

## The three variants

There are three Search variants. Each starts from the design the MCP attaches when the config is created — the wiki keeps no copy of any of them:

`${CLAUDE_PLUGIN_ROOT}/docs/wiki/base-templates/search/README.md` → *Variants* and *Choosing a variant* has the table: **desktop-overlay** (the default; `target=DESKTOP`, `desktopDesign=OVERLAY`), **desktop-embedded** (results inline in a page container; `desktopDesign=EMBEDDED`) and **mobile-overlay** (`target=MOBILE`). The desktop JS bails at 992 px (`return;`), so mobile **always requires** its own design — pair it with whichever desktop variant is used.

Every design has the same three fields — `resultTemplate` (Liquid), `resultStyles` (CSS), `initializationCode` (JS). Where this skill says `search.liquid` / `search.css` / `search.js`, it means those three fields.

**Shared tokens are not a variant signal.** The root class `.hr-overlay-search`, the
`overlay_z_index` and `background_color_rgba` tokens, and the `body.hr-search-disable-scroll`
open-state class exist in **all three** base templates — desktop-embedded included (its
`search.css` carries `.hr-overlay-search` 200+ times). Finding them in a fetched design says
nothing about which variant it is, and a `z-index` / `background_color_rgba` edit is a
per-build step on every variant, not an overlay-only one. What *is* variant-specific:
`placement_selector` in `search.js` (desktop-embedded only) and the `product_grid_layout` /
`show_vertical_link_content` / `show_footer_navigation_island` booleans in `search.liquid`
(mobile-overlay only).

## Picking the variant — infer, don't default to "all"

When the operator doesn't specify a variant, do NOT generate all three (or even two). Infer from available signals in this priority order:

0. **Core-intake search type** (SKILL.md → *Core intake*, Q1: Embedded / Overlay) — Overlay → `desktop-overlay`, Embedded → `desktop-embedded`. This is *the* signal when the config is being **created** (no `search-key` given — a new config has no telling name yet), and it is passed to the create call as `desktopDesign` (`OVERLAY` / `EMBEDDED`), so the attached design is already the right variant (SKILL.md Step 2b).
1. **MCP config name** (from `search_listConfigs`) — the **candidate** when a `search-key` was given or an existing config was picked. The names this skill gives the configs it creates: `Mobile` → `mobile-overlay`, `Embedded Desktop` → `desktop-embedded`, `Desktop` → `desktop-overlay` (SKILL.md Step 2b). Any other name is a hint only ("mobile" → `mobile-overlay`) — older configs carry names like "Embedded overlay" that do not say which design they hold, and a plain "Desktop" may predate this convention. A name is never enough on its own: go to 2.
2. **The design markers** (from `search_getDesign`, read in Step 3 — still before the survey) — decide the variant and confirm the name: `product_grid_layout` declared in `resultTemplate` → `mobile-overlay`; `placement_selector` in `initializationCode` → `desktop-embedded`; neither → `desktop-overlay`. Name and markers agree → lock it. They disagree (a "Desktop" that carries `placement_selector`, say) → step 4. The config `type` is never a variant signal: embedded, overlay and mobile configs all report "Overlay search". Only "Instant search" matters — this skill doesn't handle instant, redirect.
3. **Operator's explicit request** — "desktop", "mobile", "embedded", etc.
4. **If signals conflict or are absent** — ask one specific question with `AskUserQuestion`, header `Variant`: "The config is named *X* and its design looks like *<variant from the markers>*. Should I build `desktop-overlay`, `desktop-embedded`, or `mobile-overlay`?" — the three variants as the options, the one the markers point to first "(Recommended)" (its marker in the description), the name's candidate second — and stop.

**Build exactly the variants in scope** (SKILL.md → *Core intake* Q0: desktop / mobile / both). Don't pair desktop+mobile on your own — when the card is silent on scope, Q0 is asked **up front** in the first batched round, never at the end after one design is already built. The mobile-specific decisions (list/grid, categories tab, Navigation Island) are booleans in the mobile base: `references/mobile-toggles.md`.

The tile body is **shared across all variants** — the product card is the same regardless of which overlay renders it. Generate the tile once (via the tile skill) and reuse it in each variant.

## Edit scope — what you actually change

Every variant's `resultTemplate` has the same slot structure inside `{% capture render_products %}` (the desktop designs open the loop with an earlier skip guard — `{%- if product.isBanner -%}` / `{%- else -%}` with an `{% unless … %}{% continue %}{% endunless %}` in each branch — that is not the slot):

```liquid
{% for product in product_list %}
  {% assign banner_size_search_desktop = product.bannerImages.BANNER_SIZE_NAME_PLACEHOLDER.url %}
  {# … skip-empty-product guards … #}
  <div class="hr-search-overlay-product{% if product.isBanner and banner_size_search_desktop != blank %} hr-search-overlay-b{% endif %}">
    {% if product.isBanner and banner_size_search_desktop != blank %}
      {# === BANNER BRANCH — leave untouched === #}
      <div class="hr-search-overlay-product-link" style="…">
        <a href="{{ product.url }}" class="hr-b-container">
          <div class="hr-b-image" style="background-image:url({{ banner_size_search_desktop }})"></div>
        </a>
      </div>
    {% else %}
      <a class="hr-search-overlay-product-link" href="{{ product.url }}">… the design's default tile …</a>
    {% endif %}
  </div>
{% endfor %}
```

**Your work is exclusively inside the `{% else %}` branch, and `scripts/splice-tile.mjs` does it.** The script parses the Liquid, finds the banner check's `{% else %}` inside the product loop, and replaces the branch's whole content — the default `<a class="hr-search-overlay-product-link">…</a>` and everything inside it — with the tile body; it also puts the container hooks on every `hr-products-container` and the cell hooks on the `hr-search-overlay-product` cell. Nothing of the default tile survives in a pushed design, and the customer's root is the direct child of `.hr-search-overlay-product` (Search keeps no Hello Retail wrapper around the tile, unlike Recom and Pages). `--show` prints the branch before anything is written; the script refuses to write while a token is unbound or the Liquid would end up unbalanced. **Never touch the banner branch** (`{% if product.isBanner … %}`).

A Search design has **no CSS slot** — older copies carried a `{{ CUSTOM_STYLING_BLOCK }}` token, which stays empty where it still exists. The skill does not author tile CSS (the tile's classes are preserved verbatim, so the customer's theme CSS styles it). The only CSS the skill emits is the TILE FILL rule below (and header-match overrides if the operator opted in — see `branding-and-header.md`).

**Outside the for-loop** (filters, captured_filters, hr-results, content blog branch, hr-close, animations): don't touch — the base template handles all of it. The sanctioned edits are listed at the top of this file; the two that apply to every build are parent-scope mirroring (container and cell) and the TILE FILL rule, both below.

## Parent / ancestor scope — mirror the tile's required ancestor hooks onto `hr-products-container`

Customer tile CSS is often **scoped under ancestors that don't exist inside the overlay**. Two flavors of the same failure:

- **Immediate parent** — the grid element that directly wraps the tile, e.g. `.products-grid .border-item` where `.products-grid` is the `<ul>` wrapping every tile `<li>`.
- **Deeper ancestors** — page/section wrappers further up, e.g. `.catalog-category-view .product-card { … }`, `.collection-page .grid .card { … }`, or a theme's layout class on `<main>`. On the storefront the whole chain wraps the tile, so the rules apply. In the HR overlay the tile sits under `.hr-overlay-search … .hr-products-container` instead — none of those ancestor classes exist, so the scoped rules silently no-op and the tile renders unstyled (no borders, ratios, hover, spacing). The tile DOM can be byte-perfect and still look broken for this reason alone. This is a **recurring field issue** — check for it on every build, not just when something looks off.

**The fix: mirror every ancestor class the tile's rules require onto every `hr-products-container`.** Descendant combinators don't care about depth — one element carrying all the hook classes satisfies `.catalog-view .products-grid .card` just as well as the real ancestor chain:

- desktop-overlay / desktop-embedded: `<div class='hr-products-container' …>` → `<div class='hr-products-container catalog-category-view products-grid' …>`
- mobile-overlay: `<div class="hr-products-container">` → `<div class="hr-products-container catalog-category-view products-grid">`

Add the hooks to **every** `hr-products-container` occurrence in each `search.liquid` (the initial-content branch **and** the search-results branch). This is **not** CSS authoring — you add only class hooks the customer's own stylesheet already targets; you write no CSS. If the tile is **self-styled** (its own classes carry the styling, no ancestor dependency), **add nothing**.

**How to find the required hooks — two methods, use both:**

1. **Selector scan (candidates).** During the survey, scan `document.styleSheets` for rules targeting the tile's own classes and collect ancestor tokens from the selector text that the tile itself doesn't carry (the tile skill has the snippet — it reports them as PARENT HOOKS). Treat the output as a candidate list: substring matches are noisy and CORS-blocked sheets are invisible to it.
2. **Empirical diff (ground truth).** Render the tile in a body-level harness (see the QA skill's injection-harness method) and diff `getComputedStyle` per element against the native tile. Properties that differ = rules not applying. Add the candidate hook classes to the harness container and re-diff — the diff going clean confirms the hook set.

**Limits — when a hook class can't work:**

- Rules scoped to **`body.<class>` or `html.<class>`** (e.g. `body.catalog-view .card { … }`) can't be satisfied by a class on a div — and adding classes to the customer's `<body>` is off-limits (it would restyle the whole page).
- Rules scoped under an **`#id`** ancestor — never duplicate an id inside the overlay.
- Rules scoped under an **element** ancestor — `ul.products li.product …`, `.woocommerce ul.products li …`. The shell cell is a `<div>`, so no class hook on it can satisfy `ul`. The tile skill collects these rules with its archive rescoper (step 4b) and returns them as an `archive-scoped:` block in SHELL CSS NOTES: append that block after the TILE FILL rule, unchanged. Field case 2026-10 (WooCommerce): the whole card style lived under `ul.products`, and the overlay tile rendered unstyled until the block was added.

For those, copy the affected rules into `resultStyles` **rescoped under `.hr-overlay-search`** (same spirit as the copied customer rules on a non-global-CSS shop; keep the copied declarations byte-identical, only the scope changes) and note it in the report.

**Cell-level hooks.** The tile skill drops the customer's grid cell (its Rule 14: the root is the card, the shell's cell replaces the customer's) and reports the cell's load-bearing classes as *cell-level* PARENT HOOKS. Mirror those onto the `hr-search-overlay-product` cell's class attribute in the loop — scope classes only. A class that set the cell's width or column position is never mirrored: the width is the shell's (TILE FILL, `product_tile_width`).

Watch for **side-effects**: a mirrored hook class may itself carry styling (e.g. `.products-grid` sets its own `display`/margins) that now applies to `hr-products-container`. HR's own grid rule (`.hr-overlay-search .hr-products-container`, two-class specificity) still wins for the result-grid columns; verify the rest in the rendered check and prefer the *minimal* hook set that makes the tile styled.

Common hook classes seen in the field: `products-grid`, `product-grid`, `collection-product`, `collection`, `grid--view-items`, `collection-grid`, `catalog-category-view`, `category-products`, and DanDomain's `product-view product-view-grid` (a real two-hook case — both classes were required, mirrored together onto every `hr-products-container`).

If you can't tell whether the styling depends on an ancestor, flag it in NOTES with the exact selector rather than guessing.

**Verify by eye, side by side — and use the computed-style diff to find whose rule differs, because the selector scan goes blind on cross-origin sheets.** `cssRules` throws on any stylesheet served from another origin (app CDNs, `custom.css`/`styles.css` on some themes), so those rules are invisible to step 1 and their ancestor hooks are never reported. The tile then renders with the theme's *fallback* styling and looks plausible rather than obviously broken — which is why a careless glance misses it. Put the overlay tile next to a native tile at the same viewport (the tile skill's FIDELITY CHECK harness works with the overlay open) and, for anything that looks off, diff the key atoms to learn *which property* differs:

```javascript
const pick = t => { const b = t.querySelector('<the tile's CTA selector>'), c = getComputedStyle(b);
  return { w: Math.round(b.getBoundingClientRect().width), pad: c.padding, radius: c.borderRadius,
           display: c.display, textAlign: getComputedStyle(b.parentElement).textAlign }; };
pick(document.querySelector('product-card'));                              // native
pick(document.querySelector('.hr-search-overlay-product product-card'));   // overlay
```

Cover at minimum the **CTA button** (width, padding, radius — an icon-only button collapsing to a full-width text button is the classic tell), its **icon vs label spans** (`display`), and the **alignment** of the control's wrapper. Do the same **while hovering**, since hover-revealed controls are the ones most often styled from an ancestor-scoped rule.

**When the tile has a hover-swap image, that is a required atom set of its own — diff it idle and hovered, and compare `getBoundingClientRect()` of both image wrappers, not just their opacity.** Two rules usually carry it, and both routinely live in CORS-blocked sheets: the swap wrapper (`position` / `top` / `left` / `right` / `opacity` / `transition`), and the **`display` of the link that wraps both images**. That second one is the trap: an `<a>` is `display: inline` by default, and `position: relative` on an inline box gives an absolutely-positioned child an unreliable containing block — the swap image can pass an opacity check (0 idle → 1 hovered) while rendering hundreds of pixels away from the main image. The pass criterion is *both wrappers report the same rect*, then the opacity swap. (Field case, a DanDomain shop 2026-09: the swap image rendered ~240 px below the main image; the theme's `.hover-image { position: absolute; opacity: 0 }` and the link's `display: block` were both in blocked sheets and only the rect comparison exposed it.) A differing property is a question, not a value to set back: find the rule that sets it natively. When `cssRules` is blocked, **fetch the stylesheet itself** (`browser_network_request` on the sheet's URL — CORS blocks script access to the parsed rules, not the file) and search it for the tile's class; the selector then tells you whether it is an ancestor hook to mirror or a theme rule to restate **verbatim, rescoped** to `.hr-overlay-search`. Say so in NOTES — restating the theme's own rule is a sanctioned addition; a rule authored from computed values is not. (Field case, store-D 2026-08: the theme's quick-add rules lived in two CORS-blocked sheets; native rendered a 38×38 icon button right-aligned, the overlay a 230×43 left-aligned text button. Identical class strings on both — only the side-by-side exposed it, and only the sheet itself said why.)

> **Static inline layout hooks live with the tile.** Inline styles the tile's layout depends on (e.g. `style="padding-bottom: 100%;"` on a ratio box) are part of the tile body and are the tile skill's responsibility to reproduce verbatim. If you spot one missing in the assembled output, flag it — don't drop it.

## Tile fill — size the reproduced tile to its grid cell

The base template sizes only **its own default tile**: the rule `.hr-overlay-search .hr-search-overlay-product > .hr-search-overlay-product-link { flex: 1 1 0; width: 100%; height: 100% }` makes that link fill the grid cell. When the tile skill reproduces the customer's tile, its root is almost always a **different element** (e.g. `<div class="product-card …">`), which that selector doesn't match — so the tile falls back to its content size and doesn't fill the cell (renders narrow / short / misaligned). A byte-perfect tile can still look wrong for this reason alone.

**The fix is one fixed rule** that sizes whatever the immediate child of `.hr-search-overlay-product` is:

```css
.hr-overlay-search .hr-search-overlay-product > * {
	flex: 1 1 0;
	width: 100%;
	height: 100%;
	text-align: left; /* ← the tile skill's ALIGNMENT value — see below */
}
```

- **When to add it:** whenever the reproduced tile's root is **not** `.hr-search-overlay-product-link` — i.e. almost every onboarding. If the root *is* `.hr-search-overlay-product-link`, the base already sizes it — add nothing. Emit **all four declarations together** — `text-align` alone is not the fill rule (field case store-SE-7, 2026-09: shipped with `text-align` only, the customer's `<li>` root sized itself to its content inside the flex cell and the tile rendered off-width).
- **Where it goes:** in `resultStyles`, right after the base's last `.hr-search-overlay-product` rule outside a media query, with the other product styling. It is the **one sanctioned CSS rule** the skill emits — a fixed, structural fill that compensates for the base sizing only its default tile. It is **not** tile styling and **not** a license to author other CSS.
- Use `> *` (not the tile's specific root class) so the fix is **automatic** — it survives tile regeneration and hardcodes nothing onto the tile markup. It harmlessly also matches the **banner branch's** immediate child, which already carries inline `width/height:100%`.
- Apply the same fix in **every** variant you generate, scoped under that variant's overlay root (desktop-overlay: `.hr-overlay-search`; desktop-embedded / mobile-overlay: the root that variant uses).
- **The `text-align` line matches the native tile's alignment** — set it from the tile skill's ALIGNMENT report; drop the line only when the native tile is genuinely centered. Full rationale: the *Tile text alignment* section below.

**Image guard — only when the rendered pair shows the image overflowing the cell.** A flex item's `min-width` defaults to `auto` (its min-content width), so an `<img>` carrying an HTML `width` attribute wider than the cell (WooCommerce block images ship `width="564"`) can still push the root past 100% unless the theme's own stylesheet caps it — a percentage `width` or a `max-width` on the image both do (verified: WooCommerce block images carry `width: 100%` from the theme, so the 564px attribute never bites there). If the fidelity pair shows that, add one guard next to the fill rule — a sizing guard, not tile styling:

```css
.hr-overlay-search .hr-search-overlay-product img {
	max-width: 100%;
	height: auto;
}
```

An inline `height` on the image (WooCommerce's `style="height:403px;object-fit:cover"`) beats the `height: auto` here, which is intended — the guard only caps width. Never add it pre-emptively: on a theme that already caps its images it is a no-op that muddies the diff.

**Why this makes every tile in a row the same height:** the results grid's default `align-items: stretch` already equalizes cell heights per row; the `height: 100%` above is what lets the tile root accept that height instead of shrinking to its content. If tiles in a row still differ in height, the rule isn't actually applying to the tile's current root — verify in the live overlay (not just in `resultStyles`) before suspecting anything else.

## Grid tracks — keep a non-wrapping tile from stretching the columns

A tile whose title or price is `white-space: nowrap` (the tile skill reports it under SHELL CSS NOTES, e.g. "title is nowrap with ellipsis") has a large **min-content width**. Two defaults then work against the grid:

- `1fr` is `minmax(auto, 1fr)`: the track grows to fit the widest item instead of sharing the width equally.
- A grid item's `min-width` is `auto`, so the cell refuses to shrink below that content.

Field case (store-DE-1, 2026-10-02): on a 375px phone the base two-column mobile grid measured 419px + 329px, wider than the screen, so titles, prices and ratings ran to and past the edges; on desktop the four initial-content columns came out 383 / 284 / 265 / 298px. The native page never shows this because its own cell is a fixed fraction of the container.

**When to add it:** the tile (or any text in it) is `nowrap`, or the rendered check below fails. Skip it otherwise — on a tile that wraps it is a no-op that muddies the diff.

**The fix — additive, same in every variant that has a product grid.** Cell first, then the column rules of the variant:

```css
.hr-overlay-search .hr-search-overlay-product {
	min-width: 0;
}
```

- **Desktop (embedded and overlay):** write every column override you add as `repeat(N, minmax(0, 1fr))` — the 4-per-row initial-content override (`references/search-data-config.md`) and the fixed-column override above already do. The base `repeat(auto-fill, minmax({{ product_tile_width }}px, 1fr))` has a fixed minimum and needs nothing.
- **Mobile:** the base grid tracks are plain `1fr`; restate them with the same specificity plus the overlay root, so the later rule wins:

```css
.hr-overlay-search .hr-search-overlay-grid-container .hr-products-container {
	grid-template-columns: repeat(2, minmax(0, 1fr));
}

@media (min-width: 768px) {
	.hr-overlay-search .hr-search-overlay-grid-container .hr-products-container {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
}

@media (max-width: 355px) {
	.hr-overlay-search .hr-search-overlay-grid-container .hr-products-container {
		grid-template-columns: minmax(0, 1fr);
	}
}
```

The title then ends in the tile's own ellipsis, as on the native page.

**Rendered check, desktop and 375px:** `getComputedStyle(container).gridTemplateColumns` shows equal tracks whose sum fits the container; `document.documentElement.scrollWidth` does not exceed `innerWidth`; the first tile's title has `scrollWidth > clientWidth` (it is truncated, not overflowing). With no Hello Retail widget, build the check as a mock: inject the design's `resultStyles` (tokens filled in) and the native tiles into a `.hr-overlay-search` container on the live category page.

### Wide content inside the tile — the cell is narrower than the native tile

Equal tracks do not stop a **tile root** from growing past its own cell. The overlay's columns are often narrower than the native grid's (a content column or filter sidebar takes width the category page does not spend), and anything inside the tile with an intrinsic width — a native `<select>` sizes itself to its longest option, a theme rule like `max-width: 265px` lets it get that wide, a long unbreakable word, a fixed-width button — then pushes the root past the cell and over its neighbour. Field case 2026-10 (WooCommerce): native tiles were 336px, the overlay's results columns 240px, and tiles with a size dropdown rendered 254–285px wide, overlapping the next column; the build checked a few ordinary tiles and never met the widest dropdown.

**Check (Step 17b, desktop and 375 px), on the worst case, not on a fixture:** run broad queries that bring the tile's widest content into the results (the longest titles, the variable products with the most options, price ranges, tiles with every badge) and assert, for **every** tile: `li.getBoundingClientRect().width <= cell.getBoundingClientRect().width + 0.5`. List each offender with the element that is wider than the cell.

**Fix, in order — derived, verify on the rendered panel before shipping:**

1. When the native page gives the tile more width than the overlay can, prefer fewer columns (the *FIXED column counts* override) so the overlay's cell is as wide as the native tile.
2. Otherwise cap the intrinsic element to its cell — scoped to the tile, right after TILE FILL:

```css
/* Native selects size to their longest option; keep them inside the overlay's narrower cell */
.hr-overlay-search .hr-search-overlay-product select {
	max-width: 100%;
}
```

   Add `min-width: 0` on the flex/grid parent only when the offender sits in one and still overflows. Never shrink the native font or padding to make it fit — that is tile styling.

<!-- capture-back: wide-tile-content status=derived -->
> 🧪 **Capture-back:** derived from one field case; the first build that ships the cap re-runs the every-tile width assertion and flips this to *verified live* with platform, date and column width.

## Tile width — match `product_tile_width` to the native tile's rendered width

The base template's `{# text product_tile_width = "214" #}` is an arbitrary placeholder, not derived from the customer's actual layout. Left alone, the overlay's tiles render at the wrong width compared to the native category-page tiles — a visible mismatch even when the tile itself is pixel-perfect. This has come up as a "make it match native" follow-up request more than once — treat it as a **standard build step**, not something to wait for the operator to ask for.

**Read the native tile's rendered width during the survey** — the actual on-screen width of a single product tile on the category page (e.g. via `getBoundingClientRect()` on the tile root), at the surveyed viewport.

**Apply it — this token only:**

- Set `{# text product_tile_width = "…" #}` to that measured width in px.
- **Change nothing else.** Don't touch `gap`, `grid-template-columns`, or any other grid CSS — this is a single config-token value change, not a CSS edit.

**Self-check:**

- [ ] Native tile's rendered width measured during the survey (not guessed).
- [ ] `product_tile_width` set to that value — no other grid property touched.

### When the native page uses FIXED column counts — override the columns, not just the width

The base grid is `repeat(auto-fill, minmax({{ product_tile_width }}px, 1fr))`. The `1fr` **stretches** tiles to absorb leftover space: at widths just under a column boundary, tiles render dramatically larger than native (a <760px pane renders ONE full-width tile), and at common laptop widths you get fewer, fatter columns than the native page. Many storefronts — especially headless/MUI grids — instead use a **fixed column count per breakpoint** (e.g. always 4-across on desktop) with tiles shrinking fluidly. Verified on a live onboarding: the operator's first feedback on the draft was "tiles are too big" — the auto-fill stretch, not the tile.

**Check during the survey:** read the native grid's computed `grid-template-columns`. Repeated *pixel* values (e.g. `352.5px 352.5px 352.5px 352.5px`) or `repeat(4, …)` = fixed count. `auto-fill`/`auto-fit` = fluid; keep the base rule.

**If fixed, add a products override** (after the base rule):

```css
.hr-overlay-search .hr-products-container {
	grid-template-columns: repeat(4, minmax(0, 1fr));
	gap: 10px;
}

@media (max-width: 1250px) {
	.hr-overlay-search .hr-products-container {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
}
```

**…and give the filter row the same columns and gap in the same edit.** Without it the filters keep their own layout and fall out of line with the tiles below them (field case 2026-10: three filters of 348 / 303 / 357 px above 4 tile columns of 240 px). In the default embedded design the filter row is a flex row (`display: flex; flex-wrap: wrap` on `.aw-full-search-results__filter-wrapper`, `flex: 1 0 auto` on each filter), so the alignment needs `display: grid` as well — columns alone do nothing on a flex container. Use the same count, gap and breakpoint as the products:

```css
/* Filters sit on the same columns as the product tiles */
.hr-overlay-search .aw-full-search-results__filter-wrapper {
	display: grid;
	grid-template-columns: repeat(4, minmax(0, 1fr));
	gap: 10px;
}

@media (max-width: 1250px) {
	.hr-overlay-search .aw-full-search-results__filter-wrapper {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
}

.hr-overlay-search .aw-full-search-results__filter-wrapper > .aw-filter__single-wrapper {
	min-width: 0;
}
```

Fewer filters than columns leave the last columns empty — each filter still sits exactly over a tile column. **Check (Step 17b):** each filter's `getBoundingClientRect().left` and `width` equal the tile column below it (±1 px) at every breakpoint of the override, and each dropdown still opens at least 220 px wide. An operator who asks for filters sized to their text instead gets `references/layout-options.md` → L4 (b).

<!-- capture-back: filter-row-aligned status=derived -->
> 🧪 **Capture-back:** the grid conversion is derived from the default embedded design's filter CSS, not yet rendered on a build; the first build that ships it measures filter vs tile columns at both breakpoints and flips this to *verified live* with platform, date, columns and gap.

Mirror the native column count; add one step-down breakpoint (the desktop-overlay JS exits ≤992px, so nothing narrower is needed). **Ask the operator about the gap** with `AskUserQuestion` — header `Grid gap`: *<native>px — the native gap (Recommended)* / *10px — tighter*, *Other* for another value — matching the native gap exactly (e.g. 57px) is the parity default, but operators often prefer a tighter overlay grid (10px came up in practice); it's a one-line preference, so confirm rather than assume.

## Self-contained tile CSS — CSS-in-JS storefronts only

On shops whose CSS is not global (MUI/Emotion and other CSS-in-JS storefronts) a tile with its classes kept does not get its styles on every page the overlay opens from. When the customer cannot make the tile CSS global, the tile skill hands over a **copy of the customer's own rules** under CSS BLOCK (verbatim, rescoped under `.hr-overlay-search`, keyed on the stable label classes) — the cause and the question to the operator are in `../../tile-extractor/references/css-ownership.md`, the two checks that prove it in `../../tile-extractor/references/centra.md` → *Prove it before treating a shop as CSS-in-JS*. **Appending that copy to `resultStyles` is a sanctioned edit** — treat it as part of the tile drop-in, place it after the TILE FILL rule, and don't edit its values here. Everything else about the no-tile-CSS rule still stands for classic themes. Details: the tile skill's `../../tile-extractor/references/centra.md`.

## Page-dependent restatements — classic themes whose CSS changes by page type

A classic theme's CSS is global, yet the same tile can still render differently depending on where the overlay opens — rules keyed on a page-type body class, and stylesheets a platform loads only on some templates. Why, and how each case is found: `../../tile-extractor/references/survey-snippets.md` → *PAGE-TYPE CSS*. The tile skill reports each case under SHELL CSS NOTES as a `page-dependent:` line with the category-page values (its step 4g).

**Restating them is a sanctioned edit.** For each line, copy the theme's own rule — or the category-only sheet's rules that reach the tile — with the **category-page values**, scope every selector under `.hr-overlay-search`, and append the block after the TILE FILL rule with a one-line comment naming the cause. Cover the whole rule family (every badge slot, not only the one you saw move). Never reconstruct values from computed styles, and never restate rules that do not differ between page types. The scope under `.hr-overlay-search` is enough to beat a page-type rule of the same shape (`.single-product .badge:nth-last-child(1)` is 0-3-0; `.hr-overlay-search .hr-search-overlay-product .badge:nth-last-child(1)` is 0-4-0).

Field case (WooCommerce block theme, 2026-10):

```css
/* Badge slots: the theme moves them to the top on product pages (.single-product); restate the category-page offsets */
.hr-overlay-search .hr-search-overlay-product .badge:nth-last-child(1) { top: unset; bottom: 120px; }
/* … one rule per slot, 2–5 … */

/* WooCommerce product-image block: its stylesheet loads only on category pages; restate it */
.hr-overlay-search .wc-block-components-product-image { display: block; position: relative; text-decoration: none; }
.hr-overlay-search .wc-block-components-product-image a { border: 0; border-radius: inherit; box-shadow: none; display: block; text-decoration: none; }
.hr-overlay-search .wc-block-components-product-image img { border-radius: inherit; max-width: 100%; vertical-align: middle; }
.hr-overlay-search .wc-block-components-product-image__inner-container { bottom: 0; display: flex; flex-direction: column; left: 0; padding: 12px; position: absolute; right: 0; top: 0; }
```

Verify with the cross-page check in SKILL.md Step 17b: the same tile, opened from the homepage, category page, product page, cart, account page and a 404 URL, gives the same height, image box and badge offsets.

## Tile text alignment — match the native tile, don't inherit the base's center

The base template centers text at **two** levels: the overlay root rule (`.hr-overlay-search`, all three variants) **and** the grid-cell rule (`.hr-overlay-search .hr-search-overlay-product`, desktop-overlay / desktop-embedded) both carry `text-align: center;`. Because `text-align` inherits, a tile whose elements never set their own renders **centered** inside HR while the storefront shows it left-aligned (`../../tile-extractor/references/survey-snippets.md` → *TILE CONTENT ALIGNMENT*). It only shows up in a side-by-side rendered comparison, so check for it proactively rather than waiting for QA to catch it.

**Check it during the survey:** read the native tile's computed `text-align` (`getComputedStyle` on the title/price/description elements). When the tile skill built the tile, its report carries this as the **ALIGNMENT** line (see `tile-extractor` → "TILE CONTENT ALIGNMENT") — use that value.

**The fix — one declaration on the tile-fill rule:** when the native alignment isn't `center`, add `text-align: <native value>` (usually `left`) to the TILE FILL rule (`.hr-overlay-search .hr-search-overlay-product > *`), as shown in the Tile fill section above. The tile's whole subtree then inherits the native alignment from its root, overriding both base ancestors at once. Elements that set their own alignment directly (e.g. a badge's `text-center` class) are unaffected — their own declaration beats inheritance, exactly as on the storefront.

**Why not scope it to `.hr-search-overlay-product-link > *`?** The custom tile is a direct child of `.hr-search-overlay-product`, so that rule matches nothing.

**Why not delete `text-align: center` from the base rules instead?** Deleting it from the cell rule alone is a no-op — the tile still inherits `center` from the `.hr-overlay-search` root rule. Deleting it from the root as well risks shifting HR's own chrome (anything relying on inherited centering). The tile-fill declaration fixes the tile without touching either base rule.

**When to apply it:** whenever the native tile's alignment isn't `center` — a standard part of the tile-vs-native comparison during the build, in every variant that gets a reproduced tile (the root-rule centering exists in all three variants, including `mobile-overlay`).

**Self-check:**

- [ ] Native tile's text alignment checked (`getComputedStyle` / the tile skill's ALIGNMENT line) during the survey.
- [ ] If it isn't `center`, `text-align: <native value>` added to the TILE FILL rule — no base rule edited, no other property touched.

## Remove the overlay reset block (temporary — until Hello Retail removes it from the default design)

The embedded and overlay designs ship a universal reset near the top of `resultStyles` (the mobile design has none — when the block is absent this step is a no-op):

```css
.hr-overlay-search * {
	padding-inline-start: 0;
	margin-block-start: 0;
	margin-block-end: 0;
}
```

It zeroes **padding-left** and **vertical margins** on *every* descendant of the overlay — which flattens the customer's reproduced tile and its labels (sale tag, discount/savings %, badges) because it's a same-specificity collision that loads *after* the theme CSS. **Delete this block** from `resultStyles` as a standard build step so the customer's own stylesheet (present on live embedded *and* overlay, since the overlay is injected into their page) styles the tile naturally.

- **What to remove:** exactly the four lines above (the `.hr-overlay-search * { … }` rule with those three properties). Leave the surrounding `/* CSS Resets */` comment header in place — harmless.
- **What to add in the same edit — always, not "when it shows":** the content-heading rule from *Known casualty* below, in the `/* Category + Content */` section. The removal and the rule are one sanctioned edit: the heading only renders once a content feed is configured (often after the first screenshot), so waiting to see the symptom ships it (field case 2026-10: the rule was read, not applied, and QA found "Kategorier"/"Mærker" sitting below "Produkter").
- **Heads-up — it also normalized HR's own chrome.** That reset wasn't tile-specific; it also stripped default UA margins/padding from HR's own `<ul>` filter lists, `<p>`/`<h2>` titles, and the results header. After removing it, **QA the overlay chrome** (filters, header, result subtitle) for reintroduced default spacing. If chrome regresses, the safer fallback is to *scope* the reset to exclude the tile subtree instead of deleting it — but default to deletion and verify.
- **Known casualty — the content-feed heading (field-confirmed, store-SE-6 2026-07).** The content column's `h2.hr-title` wrapper has **no margin rule of its own** (only its inner `.hr-content-header` div is styled), so once the reset is gone the UA `h2` margin pushes "Categories"/"Brands" ~27px below the "Products" heading. No default design ships the fix yet, so add it per design once the reset is gone:

  ```css
  .hr-overlay-search .hr-results .hr-content .hr-title { margin: 0; }
  ```

- **Re-run the chrome QA after later search-data changes.** Chrome that isn't configured yet isn't in the DOM to check — link content especially: a design QA'd before `search_updateLinkContent` never rendered the content column, so heading regressions like the one above only surface after the content feed is added. Any later change that adds new chrome (link content, redirects, initial content) re-triggers the chrome QA.
- **Check it rendered:** with a content feed configured, the tops of "Categories" / "Brands" and "Products" measure equal on the rendered panel.
- **Why temporary:** the goal is to have Hello Retail remove this block from the default desktop designs (product engineering owns them). Until that lands, strip it per design here. Once it is gone upstream, this step is a no-op.

## Tile gutter padding — strip it when it's grid-gutter, keep it when it's card chrome

Many themes (especially older Shopify) space their columns with **per-tile horizontal padding** instead of a grid `gap`, because the native grid had no `gap` (e.g. `.grid-product { padding: 0 10px; }`). HR's `.hr-products-container` is `display:grid` with its own `gap`, so that native padding is redundant — and the overlay reset (`.hr-overlay-search * { padding-inline-start: 0 }`) zeroes only the **left** side, leaving an **asymmetric, right-only** gutter that visibly shifts every tile. A byte-perfect tile can look lopsided for this reason alone.

**Decide by what the padding *is* — don't blanket-strip:**

- **Gutter padding** — the tile root has **no border / background / box-shadow** and the padding is just symmetric horizontal column spacing → **neutralize it and let HR's grid `gap` own the spacing.** Add a per-design rule and (optionally) bump `gap` to match the native column rhythm:

  ```css
  .hr-overlay-search .hr-search-overlay-product > .TILE_ROOT_CLASS { padding-left: 0; padding-right: 0; }
  ```

  (`.TILE_ROOT_CLASS` = the reproduced tile's root, e.g. `.grid-product`. The `.hr-products-container` `gap` already exists — raise it if the native rhythm was wider.)
- **Internal card padding** — the tile root **has its own border / background / shadow** (a real card) → **keep the padding**, or content touches the card edge. Do nothing.

Heuristic during the survey: read the tile root's computed `border` / `background-color` / `box-shadow`. All empty/transparent → gutter → strip + gap. Any card chrome present → keep. This is a **conditional third edit** outside the loop (alongside the parent-scope class and the TILE FILL rule); apply it only when the gutter case is confirmed, and never strip a card's internal padding.

## Overlay z-index — keep the header, its menus AND the theme's drawers above the search

The base sets the overlay's stacking via `{# text overlay_z_index = "29" #}` → `z-index: {{ overlay_z_index }}` on `.hr-overlay-search`. The overlay is a **body-level** element, so its `z-index` competes with the site's **top-level stacking contexts** — and at 29 it paints **over the site header and its nav dropdown menus**, which looks broken (the menu disappears behind the search).

**Always set `overlay_z_index` to one less than the site header's top-level stacking z-index**, so the header and its dropdowns stay on top.

**Find the right number — compare at the same stacking level (this is the trap):**

- The number you want is the **header's outermost positioned wrapper** — the `position: sticky`/`fixed` element that is a (near-)direct child of `<body>` and establishes the header's stacking context (e.g. Shopify's `shopify-section header-section`). Use **its** computed `z-index`.
- **Do NOT use a nested dropdown's z-index.** A dropdown at `z-index: 100` that lives *inside* a `sticky; z-index: 6` header is confined to the header's context — its 100 is meaningless against the body-level overlay. The header context root (6) is what the overlay actually competes with. So the correct overlay value is `6 − 1 = 5`, **not** `100 − 1 = 99`.
- **The header is not the only layer — enumerate every body-level overlay the theme can open over the search.** Cart drawer / side cart, quick-add or variant-picker drawer, and modals are their own `position: fixed` body-level elements with their **own** z-index, independent of the header's. A shopper reaches them *from inside* the search (add to cart from an HR tile → the side cart opens), so if the overlay outranks them they open behind it — legible only where the overlay's background doesn't cover them, and the overlay swallows their clicks. **Take the LOWEST z-index across all of them (header included) and set `overlay_z_index` to that minus 1.** Survey snippet:

```javascript
// every body-level fixed layer that can open over the search
[...document.querySelectorAll('body *')].filter(e => {
  const c = getComputedStyle(e);
  return c.position === 'fixed' && c.zIndex !== 'auto' && +c.zIndex > 0;
}).map(e => ({ el: e.tagName.toLowerCase() + '.' + (e.className + '').split(' ')[0], z: getComputedStyle(e).zIndex }));
// -> also open the cart drawer once; some themes only mount it on first use
```

- **Never raise `overlay_z_index` to beat the theme's own predictive-search dropdown.** That dropdown is driven by the same input HR binds to, so it is a *suppression* problem, not a stacking one — see **Native search suppression** below. Raising the overlay above the header to win that race silently pushes it above the nav menus and the cart/quick-add drawers too, converting one visible bug into three. (Field case, store-D 2026-08: `overlay_z_index` was raised 29 → 41 for exactly this reason; the header sat at 30 and both drawers at 40, so the mega-menu and the side cart both rendered behind the search. Suppressing the native dropdown and keeping the overlay at 29 would have avoided all of it.)

Survey snippet (run while the dropdown is open if you can):

```javascript
// header's top-level stacking root z-index
const wrap = document.querySelector('.shopify-section.header-section, #shopify-section-header, header')
  ?.closest('[style*="z-index"], .shopify-section') || document.querySelector('header');
getComputedStyle(wrap).zIndex; // -> use (this value − 1) for overlay_z_index
```

Set it in **every** variant. If the header's wrapper is `z-index: auto` (no explicit value), the header has **no stacking context of its own**, so *any* positive `overlay_z_index` covers its `z-index: auto` dropdowns — lowering the overlay does not help; use the *Embedded — raise the header while the panel is open* rule below (it applies to any variant where the site header stays visible over the search) — or ask the operator for the header's intended stacking value.

### Embedded — raise the header while the panel is open (the dropdown-behind-the-panel fix)

Field case (test site, 2026-09-04): embedded panel open, the header's nav dropdown rendered **behind** the results. Lowering `overlay_z_index` is not enough on embedded, for two reasons the overlay-variant reasoning above misses:

- **A header with no stacking context can't be "above" anything.** If the header wrapper is `position: static` or `z-index: auto`, its dropdowns paint at the `auto` layer. The panel is a body-level positioned element appended last with a positive `z-index`, so it covers them at **any** positive value — `5` no more than `29`.
- **Blur creates a stacking context.** With `enable_background_blur = true`, the base applies `filter: blur(8px)` to every direct body child while the panel is open (`body.hr-search-disable-scroll > *`). A filter establishes a stacking context, so the header's dropdowns are trapped inside it at the header's z (`auto` → below the panel) — and the header itself is blurred, which embedded never wants. The embedded base defaults the boolean to `false`; a design copied from an overlay config often carries `true`. **Read the value in the design before deciding.**

**The rule — one block in `resultStyles`, scoped to the open state so nothing changes while the panel is closed:**

```css
/* Embedded: keep the site header and its dropdowns above the results panel while search is open */
body.hr-search-disable-scroll > <HEADER_TOP_LEVEL_WRAPPER> {
	position: relative;      /* ONLY if the wrapper's computed position is static — never override sticky/fixed */
	z-index: <overlay_z_index + 1>;
	filter: none;            /* ONLY when enable_background_blur is true */
}
```

- `<HEADER_TOP_LEVEL_WRAPPER>` is the header's **direct-body-child** wrapper — the same element the z-index survey and the placement anchor use. Declare only what is needed: `position` only when static, `filter` only when **this design's** `enable_background_blur` is on (never to counter a sibling config's blur — that is an operator item); `z-index` always.
- **Header nested in a page wrapper that also holds the content** (`.page-wrapper > header + main`): raising that wrapper would lift the content above the panel too. Target the header element itself (`body.hr-search-disable-scroll <header-selector>`) **and** check that no ancestor between it and `<body>` establishes a stacking context (`transform`, `filter`, `opacity < 1`, `will-change`, positioned with `z-index` ≠ `auto`).
  - **The ancestor's only stacking cause is its `z-index`** (typical: an off-canvas menu plugin wrapping the page, e.g. mmenu's `.mm-page.mm-slideout` at `position: relative; z-index: 1`) → **release it while the panel is open** and keep the panel just under the header: `.hr-search-disable-scroll <wrapper-selector> { z-index: unset !important; }` plus `overlay_z_index` = the header's z − 1. The header then competes at root level and its dropdowns open over the panel. Then run the follow-up in *Embedded — page content painting over the panel* below — releasing the wrapper brings every z-indexed element inside it to root level too.
  - **The cause is `transform`, `filter`, `opacity` or `will-change`** → the header cannot be lifted out of it without changing how the page renders — say so, name the ancestor and its property, and ask the operator.
  - **Test more than one page load and template.** Wrappers injected by a script can be missing on some loads — a performance plugin that delays scripts until the first interaction (Nitro and similar) leaves a fresh desktop load without the wrapper while the product page, or the same page after a resize, has it (field case, store-DK-2 2026-10). The release rule is harmless when the wrapper is absent, so ship it whenever the wrapper appears on any template.
- **Dropdowns portaled to `<body>`** (the theme's JS renders them as separate body children): they compete with the panel at root level on their own z-index, so this rule does nothing for them — set `overlay_z_index` below *their* z, or include them in the same open-state rule.
- The other constraint still holds: `overlay_z_index` stays **below** the cart / quick-add drawers and modals (the enumeration above).

**Verification is programmatic, not visual** (Step 17b — mandatory on embedded). With the panel open, open a nav dropdown with a real hover or click, then:

```js
const dd  = document.querySelector('<open-dropdown-selector>');
const r   = dd.getBoundingClientRect();
const hit = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(20, r.height / 2));
({ onTop: dd.contains(hit), hit: hit.tagName + '.' + (hit.className + '').split(' ')[0] });
```

`onTop: true` is the pass. A `hit` of `.hr-overlay-search` or any of its descendants is the fail — the panel is covering the dropdown. Take the screenshot of the open dropdown over the panel as evidence, repeat for a mega-menu if the theme has one, and once more with the cart drawer open.

**Field verification (a PrestaShop test site, 2026-09-04)** — `#header` is `position: relative; z-index: 999`, nested in a static `body > main`; the embedded design had `overlay_z_index = 1039` (chosen to sit under Bootstrap's `.modal-backdrop` at 1040) and `enable_background_blur = false`, yet `body > main` computed `filter: blur(8px)` while the panel was open — that blur came from a **sibling** LIVE desktop overlay's stylesheet on the same site, so the matrix below reflects a contaminated state; with the sibling hidden or archived, lifting the header (or lowering `overlay_z_index` under 999) suffices on its own. Probe results with the dropdown open, injected as session-only styles:

| Variant | Result |
|---|---|
| A — `overlay_z_index` 998 only (the classic Step 7b move) | **FAIL** — `main`'s blur stacking context still traps the header |
| B — `filter: none` on `main` only | **FAIL** — header 999 under panel 1039 |
| C — `filter: none` on `main` + `overlay_z_index` 998 | PASS |
| D — `filter: none` on `main` + `#header { z-index: 1040 }` while open (this rule) | PASS |

Two lessons that are now part of the procedure:

- **Sibling configs are the operator's problem, not this design's.** Every search config's CSS is injected at load and all key off the shared `body.hr-search-disable-scroll` class, so a LIVE desktop overlay with blur on blurs the page (and traps the header) whenever the embedded draft opens. **Do not compensate for that in this design's CSS.** Work in isolation instead: hide every *other* search config in the widget while measuring and fixing (below), and if a LIVE or draft sibling still interferes at handoff — it blurs the page on the shared open-state class, or two overlays mount — put it on the operator's list: archive the sibling or switch its blur off before launch. `filter: none` in the open-state rule is for **this** design's `enable_background_blur = true` only.
- **Isolate the config under test in the widget first.** On a logged-in session every INTERNAL_REVIEW/REVIEW search config with *Show* on renders *alongside* whatever is LIVE — two `.hr-overlay-search` elements stacked. Toggle the other search entries' *Show* off in `#addwish-panel-root` (a session-only preview control; never touch *Publish*) before probing, or the measurement mixes two designs. The order that works: open the widget's **Search** tab (the config list only exists after that click), switch each sibling's *Show* off — **each toggle reloads the page**, so a script that toggles and then reads in the same call loses its context; toggle in one call, read the states in the next — then confirm only the config under test reads *on*. **Those toggles reset on every page load** — after the post-push reload and after every navigation, re-hide the siblings; and **count the panels** (`document.querySelectorAll('.hr-overlay-search').length`): a sibling can still mount underneath with its toggle off (field case, store-DK-2 2026-10 — faint ghost tiles behind the panel), so take every reading from your own panel and report the sibling for archiving before launch, and in the probe select the embedded panel explicitly (`[...document.querySelectorAll('.hr-overlay-search')].find(o => !o.querySelector('.hr-header .hr-logo'))`) rather than the first match, which may be the desktop overlay. **And read every rendered value from inside `.hr-overlay-search` — never from the widget panel's own subtree.** `#addwish-panel-root` embeds preview tiles of *other* designs in its tabs (the recommendation-box list renders a real tile per box), and an accessibility-tree read or a text `find()` returns those first: a price, badge or CTA string picked up that way belongs to a different design and a different price filter. (Field case, a DanDomain shop 2026-09: a "DKK" price read from the widget's recom-box preview passed the format check while the overlay itself rendered "kr." on every tile.)
- **After the push, verify the persisted version, not the injected one.** Reload (so any session-injected `<style>` is gone), confirm the new rule is present in the page's inline `<style>` elements, then re-run the probe. Also read the design back with `search_getDesign` and byte-compare `resultStyles` against the file you intended to send — the push retypes a ~30 KB field, and a transcription slip would corrupt the customer's CSS silently (field-verified byte-identical on a PrestaShop test site, 2026-09-04).

### Embedded — page content painting over the panel

The panel sits low (`overlay_z_index` just under the header), so anything on the page with a higher z-index paints **over** it — badge plugins are the usual case (YITH badges at `z-index: 50`: "Dagspris" stickers from the category grid behind showed through the results, store-DK-2 2026-10). It happens with or without a page wrapper: without one, the page's elements already compete at root level; releasing a wrapper (above) brings the ones inside it there too.

**Survey, with the panel open:**

```js
const z = +getComputedStyle([...document.querySelectorAll('.hr-overlay-search')].pop()).zIndex;
[...document.querySelectorAll('body *')].filter(e => {
  if (e.closest('.hr-overlay-search, header, #addwish-panel-root')) return false;
  const c = getComputedStyle(e);
  return c.position !== 'static' && c.zIndex !== 'auto' && +c.zIndex >= z && e.getBoundingClientRect().height > 0;
}).map(e => e.tagName.toLowerCase() + '.' + (e.className + '').split(' ')[0] + ' z=' + getComputedStyle(e).zIndex);
```

Leave the theme's own drawers, modals and cookie / chat widgets alone — they are meant to be above (the *Overlay z-index* enumeration). Everything that belongs to the page content gets one open-state rule, scoped to the content container so the same classes inside the HR tiles are untouched:

```css
/* Page content with a high z-index paints over the panel: drop it below while search is open */
body.hr-search-disable-scroll <content-container> <selector> {
	z-index: 0 !important;
}
```

**Check (Step 17b):** a hit-test on each of those elements' centres lands on the panel, not on the element.

### Embedded — close button under a header overhang

Some themes hang an element below the header — an absolutely positioned search bar, a sticky strip — that overlaps the top of the embedded panel. The base close button sits at `top: 20px`, so its top is hidden under the overhang (field case, store-DK-2 2026-10: the theme's search bar ended 40px into the panel and covered the button's top 20px).

**Measure** with the panel open: the overhang's bottom edge minus the panel's top. If it is greater than `20px`, move the button below it with a little gap — overriding with the **base selector**, because a shorter one loses on specificity and changes nothing (that happened on the field case):

```css
/* The theme's <element> overlaps the panel's top <N>px: keep the close button below it */
.hr-overlay-search .hr-close button.hr-close-btn {
	top: <overhang + ~16>px;
}
```

**Check (Step 17b):** `document.elementFromPoint` at the button's top edge (centre x, top + 4px) lands on the button.

### Skip link showing as a bar while search is open

The base JS adds a "Skip to products" link (`.hr-skip-content`, the `label_skip_to_products` text) next to the trigger input — **outside** the panel, inside the theme's header markup. It hides itself with `position: fixed; top: -100px` and appears on keyboard focus. When an ancestor of the input offsets fixed positioning (a transformed or offset header container), the link lands **inside** the viewport instead: a black bar with the skip text across the header and logo (field case, store-DK-2 2026-10: the offset was 144px, so it showed at 44px; the LIVE config on the same site had the same bar).

**Check, with the panel open:** every `.hr-skip-content` that isn't focused has a bottom edge above 0. If one is visible, add — **unscoped**, because the link is not inside `.hr-overlay-search`:

```css
/* The skip link next to the theme's search input is fixed inside an offset ancestor: its hidden top lands in view */
.hr-skip-content:not(:focus) {
	top: -400px;
}
```

The focused state is untouched, so keyboard users still get the link. List it under **Base defects** in the report: a hidden position that depends on the ancestors is the base design's bug, and Hello Retail should fix it upstream.

### Embedded — the page behind the panel stays in the keyboard order

The embedded panel covers the page content, but covering is visual only: every link, checkbox and button under it still takes Tab focus and is still read by screen readers. A keyboard user presses Tab dozens of times with nothing visibly happening before reaching the panel; a screen-reader user hears a page they cannot see. No screenshot shows it (field case 2026-11, Magento 2 embedded: 92 Tab presses from the search input to the panel's close button, 84 of them on product links, filter checkboxes and footer links under the panel; the build's rendered checks all passed and QA found it).

**The fix — mark the covered content `inert` while the panel is open.** `inert` takes an element and everything in it out of the Tab order, the accessibility tree and pointer events. Add this inside `activate()`, next to `close_overlay()`:

```js
	// The page content the panel covers leaves the keyboard and screen-reader order while search is open
	function set_page_inert(state) {
		if (!state) {
			document.querySelectorAll("[data-hr-inert]").forEach(function(element) {
				element.removeAttribute("inert");
				element.removeAttribute("data-hr-inert");
			});
			return;
		}
		// The shop's own message region (add-to-cart confirmation, role=alert) stays outside the inert part
		document.querySelectorAll("<COVERED_CONTAINERS>").forEach(function(element) {
			var messages = element.querySelector(":scope > <MESSAGE_REGION>");
			var targets = messages ? Array.from(element.children).filter(function(child) { return child !== messages; }) : [element];
			targets.forEach(function(target) {
				target.setAttribute("inert", "");
				target.setAttribute("data-hr-inert", "");
			});
		});
	}
```

Call `set_page_inert(true);` in `open_overlay()` right after the `hr-search-disable-scroll` class is added, and `set_page_inert(false);` in `close_overlay()` right after it is removed. Two calls and one function — the base functions are otherwise untouched.

- **`<COVERED_CONTAINERS>` names the content the panel covers, never "everything except the panel".** Header nested in a page wrapper together with the content (Magento Luma: `.page-wrapper > header + main + footer`) → `.page-wrapper > *:not(.page-header)`. Header a direct child of `<body>` → name the content containers themselves (`main`, `footer`, a breadcrumb bar); **derived, not yet rendered on a build** — a `body > *:not(header)` selector would also switch off the things that must stay usable.
- **Never inert:** the header (it holds the trigger input, the nav and the cart link), the panel itself, the theme's cart / quick-add drawers, modals, the consent banner and chat widgets — the same layers *Overlay z-index* keeps above the panel.
- **`<MESSAGE_REGION>` is the shop's own announcement region** (Magento: `.page.messages`, the `role="alert"` container the add-to-cart confirmation is written into). Left inert, the confirmation is no longer announced after an add-to-cart from an HR tile — the first version of this fix did exactly that and QA found it one run later. Find it by adding to cart on a native tile and reading which `[role=alert]` / `[aria-live]` element receives the text. No such region inside the covered containers → the `messages` branch never matches and the container goes inert as a whole.
- **Only its own attributes come off.** The `data-hr-inert` marker is what `set_page_inert(false)` removes, so an `inert` the theme set itself survives the close.
- **Re-applied on every open.** `open_overlay()` runs each time the panel opens (including the reopen after a close and the restore after Back from a product page), so the call sits there, not in the one-time init.

**Check (Step 17b) — `scripts/keyboard-pass.js`:** with results showing, Tab from the search input: no stop on an element the panel covers, the close button reached within a handful of presses (the header's own links and the panel's skip link are legitimate stops), and after closing `document.querySelectorAll("[inert]").length` is back to what it was before opening. Then add to cart from an HR tile: the shop's message element has no `inert` ancestor. Run it on a category page and a product page — templates differ in what sits between the header and the content (breadcrumbs, upsell boxes). The on-site Hello Retail widget adds Tab stops of its own in a logged-in session; the script leaves them out of the count.

List it under **Base defects** in the report: the default embedded design ships without this, so every new config starts with it.

<!-- capture-back: embedded-inert status=verified-live-one-platform -->
> 🧪 **Capture-back:** verified live on Magento 2 (Luma-based theme, header nested in `.page-wrapper`), desktop embedded, 2026-11: 92 → 3 shopper Tab presses to the close button, add-to-cart confirmation announced, nothing inert after close. Not yet rendered: a header that is a direct `<body>` child, and the overlay variants (their panel covers the header too, so the set of containers differs). The first build on either adds its selector and result here.

## Native search suppression — hide competing autocomplete/search when HR is active

Most storefronts fire their own autocomplete or instant-search dropdown when the user types in the search input — the same input HR Search binds to. The result is two UIs overlapping: HR's results **and** the site's native dropdown stacked on top of each other. Always check for this and suppress the native UI.

**How to detect it:** During the survey — with **every** Hello Retail search hidden in the on-site widget, LIVE ones included, because a LIVE config on the same input hides the shop's dropdown itself — focus the trigger input and type a few characters. Inspect the DOM for any newly visible element that is not `.hr-overlay-search` — a dropdown, a results panel, a live-search widget (common class names: `.l-autocomplete`, `.autocomplete-results`, `.search-suggestions`, `.predictive-search`, `.tt-menu`, `.search-dropdown`). If one appears, note its selector. Then query the platform's selector from the table below directly: a dropdown that is in the DOM and filled with suggestions counts, visible or not.

**The fix — one CSS rule in `resultStyles`:**

```css
/* Suppress native search dropdown when HR Search is active */
body.hr-search-disable-scroll .<native-selector> {
    display: none !important;
    visibility: hidden !important;
}
```

`body.hr-search-disable-scroll` is the class HR adds to `<body>` while the overlay is open (`open_overlay()` adds it, `close_overlay()` removes it). Scoping the rule to that class means the native dropdown is hidden only while HR Search is active — it comes back as soon as HR closes.

**On `desktop-embedded`, drop the body-class scope for the dropdown.** There the trigger is the shop's own input and focus returns to it on close, so "comes back as soon as HR closes" is the defect: the dropdown reappears with the suggestions of the query just closed. Write the rule on the bare selector (`<native-selector> { display: none !important; visibility: hidden !important; }`); a shared backdrop stays scoped. Why, the trade-off to hand off, and the after-close check: `references/selectors.md` → *Step 3d*.

Add this rule to `resultStyles` immediately before the TILE FILL block. Replace `<native-selector>` with the actual selector you observed (e.g. `.l-autocomplete` on DanDomain, `.predictive-search__results` on Shopify Dawn, `.tt-menu` on Typeahead-based setups).

**Per-platform common selectors (check live — themes vary):**

| Platform | Common native autocomplete selector |
|---|---|
| DanDomain | `.l-autocomplete` |
| Shopify Dawn | `predictive-search` (custom element) or `.predictive-search__results` |
| Shopify (older) | `.search-form__results`, `.live-search-results` |
| Magento 2 (Luma and Luma-based themes) | `#search_autocomplete` (`.search-autocomplete`) |
| WooCommerce | `.dgwt-wcas-suggestions-wrapp` |

If the site uses a third-party search app (Algolia, Klevu, Clerk.io, Searchanise, etc.) as autocomplete only while HR handles full-search, suppress the third-party dropdown the same way.

**Self-check:**

- [ ] Trigger input focused + characters typed → no native dropdown visible while HR Search overlay is open.
- [ ] Overlay variants: native dropdown reappears normally after HR Search is closed. Embedded: it stays hidden after the panel is closed with ✕ and with Escape — no stale suggestions under the search box.
- [ ] The typing check ran with every Hello Retail search hidden in the widget, and the platform's known selector was queried directly.
