# Slider structure — the variant, edit scope, swiper init, and the clone gotcha

This is the structural shell the tile body slots into. The product card itself comes from `tile-extractor` (the `{{ TILE_BODY }}` slot); everything here is the swiper slider that wraps it.

## The variant

v0 ships a single variant, **slider**, in `${CLAUDE_PLUGIN_ROOT}/docs/wiki/base-templates/recoms/slider/` — described in `${CLAUDE_PLUGIN_ROOT}/docs/wiki/base-templates/recoms/README.md` → *Variants*.

The folder has two files: `recom.liquid` (→ MCP `templateCode`) and `recom.css` (→ MCP `templateStyles`). There is **no `recom.js`** — the only JS is the inline swiper init inside `recom.liquid`, plus any per-customer ATC/swatch script you add there.

## Edit scope — what you actually change

`recom.liquid`'s structure inside `{% for product in products %}` (the loop variable is **`products`**, not Search's `product_list`) is shown in `${CLAUDE_PLUGIN_ROOT}/docs/wiki/base-templates/recoms/README.md` → *The slot model*: each `.swiper-slide` holds a banner branch (`{% if product.isBanner == true %}`, left untouched) and an `{% else %}` branch whose `<div class="hr-product">` wraps the `{{ TILE_BODY }}` slot.

**Your work is exclusively inside the `{% else %}` branch — the `{{ TILE_BODY }}` slot, wrapped by the base's existing `<div class="hr-product">`.** Drop in the tile body's *contents*; don't add a second `.hr-product` wrapper. The tile contents come from the tile skill (Step 3) — you don't author them here.

**Exception — a complete native card tile.** When the reused tile is the customer's full storefront card (e.g. a `.product-card` with its own border, background, and internal padding), the scaffold's `.hr-product { border: 1px solid #aaa; text-align: center; margin: 10px 5px }` visibly fights it (double border, forced centering). In that case it's correct to **remove the `<div class="hr-product">` wrapper from the non-banner branch and delete the `.hr-product` rule from `recom.css`**, letting the live theme CSS style the card. If you do this: (1) leave the **banner branch's** `.hr-product` untouched, and note that banner slides lose the wrapper's `height:100%` — add a banner-scoped height rule if Retail Media is enabled; (2) the wrapper's `margin` was providing the inter-tile gap, so you must now set `spaceBetween` (see below); (3) confirm tiles stay equal-height (flex stretch on `.swiper-slide` usually holds; if ragged, add `height:100%` to the card class).

**Never touch:**

- the **banner branch** (`{% if product.isBanner == true %}`) — Retail Media markup; the operator only swaps `BANNER_SIZE_NAME_PLACEHOLDER`;
- the `swiper-wrapper` / `swiper-slide` / `swiper-button-*` structure;
- the skip-empty-product `{% continue %}` guards;
- the swiper init `<script>` (except the tuning + hook below);
- the base scaffold CSS.

`recom.css` has one slot, `{{ CUSTOM_STYLING_BLOCK }}` — **leave it empty** (see CSS below). Push `templateStyles` back unchanged, or omit it from the update.

## Banner size placeholder

`BANNER_SIZE_NAME_PLACEHOLDER` appears in the `{% assign banner_size_recom = product.bannerImages.<SIZE>.url %}` line. Replace it with the operator's `banner-size-name` if supplied; otherwise leave it and add a MISSING DATA line. Don't edit any other banner markup.

## Swiper init — tune, don't rewrite

Keep the `_.util.swiper_slider(...)` call. You may adjust:

- **`breakpoints`** — slides-per-view per width. Swiper breakpoints are **min-width**: the top-level `slidesPerView` governs the smallest range, then each breakpoint overrides upward. Confirm tiles-per-view against the **storefront's own category-grid column count** rather than guessing, and prefer real device widths. Sensible default: base `slidesPerView: 2` (0–767), `768 → 3`, `1024 → 4`. Fractional values (`2.33`, `5.5`) are the standard way to match a storefront scroll-carousel's partial "peek" tile — measure the native carousel (container width ÷ tile pitch), not the paginated grid, when the box replaces a carousel;
- **version** — the first argument (e.g. `"11.2.8"`), if a newer Swiper is needed. A design copied from HR's standard designs may ship an older pin (e.g. `"6.5.6"`) than the base template documents — modify-in-place means you **keep the copy's version** unless you're upgrading deliberately, in which case say so in the diff. Hello Retail loads only the **first** Swiper version a page asks for: a box that asks for another version silently runs on the first one's JS and CSS, and a `6.5.6` box (`swiper-container`) under `11.2.8` CSS loses rules such as `overflow: hidden`. **The root class goes with the version:** `swiper` for `"11.2.8"`, `swiper-container` for `"6.5.6"`. A design that pins `"11.2.8"` but still has `swiper-container` is broken — its slides spill out of the box — so correct the class and name it in the diff. An older customer may have other boxes on `"6.5.6"`: check that before you add a new box, and when you find one, ask the operator whether to move those designs to Swiper 11 or to use the fallback in `${CLAUDE_PLUGIN_ROOT}/docs/wiki/base-templates/recoms/README.md` → *Fallback: Swiper 6 for older customers*. Before changing the version, check the version in every other design whose boxes can render on the same pages (cart drawer and upsell boxes included); change them all or none;
- **`loop`** — usually `true`; set `false` if the tile can't tolerate clones (see the gotcha below) — and **always `false` with `cssMode`**;
- **`cssMode: true`** — use when the storefront's own carousels are native scroll containers (trackpad/wheel scrollable, often arrow-less — Shopify Dawn-family "slider" sections). The wrapper becomes a real `overflow-x: auto` + `scroll-snap` container, matching native scroll behaviour exactly without hijacking vertical page scroll. This is the route for *native scroll-container* carousels; when the customer's slider instead runs Swiper's (or Splide's) mouse-wheel module, mirror that with `mousewheel: true` — see *Mouse-wheel scroll* below. The two don't combine: Swiper ignores `mousewheel` under `cssMode`. Needs v8+ markup (root `class="swiper"`). Requires `loop: false`; kills the clone gotchas but the row stops at the last product — with a fractional `slidesPerView` make sure the box returns enough products to fill (the box's product count — a general setting, `recoms_updateGeneralSettings` — and a fallback step in its algorithm), and usually hide the `swiper-button-*` arrows to match. Field-verified: store-SE-2, store-D. → `${CLAUDE_PLUGIN_ROOT}/docs/wiki/cheat-sheets/recoms/general.md` § "Mousewheel / touchpad horizontal scroll";
- **`spaceBetween`** — the gap between slides. **First check where the gap currently comes from:** the base scaffold's `.hr-product { margin: 10px 5px }` already produces a ~10px inter-tile gap. If you keep the `.hr-product` wrapper, that margin *is* the gap — adding `spaceBetween` on top of it **double-gaps** the slider. Only set `spaceBetween` when you've removed the `.hr-product` wrapper/margin (see the "complete native card tile" exception above), and set it to the measured native grid gap. Hardcode the value, and **omit the key entirely** if detection returns null (don't pass `0`). Run this on the surveyed category page:

  ```js
  (() => {
    const tiles = [...document.querySelectorAll('[class*="product"], [class*="item"], [class*="card"]')]
      .filter(el => el.offsetWidth > 50 && el.offsetHeight > 50);
    if (!tiles.length) return { error: 'no tiles found' };
    const rects = tiles.slice(0, 8).map(el => el.getBoundingClientRect());
    const gaps = [];
    for (let i = 1; i < rects.length; i++) {
      const g = Math.round(rects[i].left - rects[i - 1].right);
      if (g > 0 && g < 100) gaps.push(g);
    }
    const spaceBetween = gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) : null;
    return { spaceBetween, viewportW: window.innerWidth, tileCount: tiles.length };
  })();
  ```

- **scoped nav selectors** — point `nextEl` / `prevEl` at `#hello-retail-{{ key }} .swiper-button-next` / `.swiper-button-prev`. The arrow `<div>`s keep the plain `swiper-button-next` / `swiper-button-prev` classes; scoping happens through the unique per-box wrapper id `#hello-retail-{{ key }}`. **Never point `navigation` at bare/unscoped `.swiper-button-next/prev`** — that collides with other Swiper instances on the page (a reviews carousel, another recom box) and the arrows end up driving the wrong slider. Always keep the `#hello-retail-{{ key }}` parent scope;
- **hidden-container placements (tabs / accordions / drawers)** — if the box's placement selector can sit inside a tab panel, accordion, an Alpine `x-show` panel, a closed drawer, or any container that is `display: none` at init time (theme tab components — e.g. Bricks tabs — collapsible sections), Swiper initialises at width 0 and the slider renders broken when the container is later opened: slides full width until the window resizes, or stacked / stuck at slide 1. The fix is Swiper's `resizeObserver` option: it watches the slider's own size with the browser's `ResizeObserver` and re-measures as soon as the container opens, whatever opened it. It depends on the pinned version:
  - **`"11.2.8"` (the base pin):** `resizeObserver` is already on by default (Swiper 7 and later), so nothing to add. If a hidden box still renders broken on 11, check that the design doesn't set `resizeObserver: false`.
  - **`"6.5.6"` (older HR standard designs):** the default is off. Add `resizeObserver: true` — HR's 6.5.6 build includes the Resize module — or bump the pin to `"11.2.8"` (see *version* above).

  Swiper's other options are weaker fallbacks: `observer: true, observeParents: true` (off by default in both versions) put a `MutationObserver` on the slider and every ancestor and re-measure on any attribute change up the tree — they catch a tab that toggles a class or `style`, miss a container opened by CSS alone (`:checked`, `:target`), and fire on unrelated changes too. A manual `swiper.update()` from a delegated click on the tab control works but ties the design to the theme's tab markup. Use them only if `resizeObserver` is unavailable;
- **`mousewheel: true`** — only when the customer's own slider scrolls with the mouse wheel **and the operator said yes** to mirroring it (see *Mouse-wheel scroll* below);
- add the **`on: { afterInit }` hook** to trigger add-to-cart init (the one permitted addition).

```js
(function(_) {
    function add_to_cart(root) {
        // platform-specific — see references/add-to-cart-js.md
    }

    _.util.swiper_slider("11.2.8", "#slider-{{ key }}", {
        loop: true,
        slidesPerView: 2,
        slidesPerGroup: 2,
        navigation: { nextEl: "#hello-retail-{{ key }} .swiper-button-next", prevEl: "#hello-retail-{{ key }} .swiper-button-prev" },
        breakpoints: {
            768:  { slidesPerView: 3, slidesPerGroup: 3 },
            1024: { slidesPerView: 4, slidesPerGroup: 4 }
        },
        on: {
            afterInit: function () {
                add_to_cart(this.el);   // this.el = #slider-{{ key }}, includes loop clones
            }
        }
    });
})(ADDWISH_PARTNER_NS);
```

`afterInit` fires **after every slide exists, including the `loop: true` clones**, so binding/init there covers every tile. Scope `add_to_cart`'s selectors to the passed `root` (or `#hello-retail-{{ key }}`) so you never touch another recom or the storefront's own grid.

## The `loop: true` clone gotcha — read before adding any ATC / swatch JS

`loop: true` **clones slides**. Clones are real DOM copies created after init, so:

1. **Never bind events directly to slide elements** (`el.addEventListener` on a `.swatch-option` found at load) — clones won't have the listener, and the original may be moved.
2. **Always delegate click/change handlers from `document`** (or the slider root) so clones are covered:

   ```js
   $(document).on("click", "#hello-retail-{{ key }} .swatch-option", function () { /* … */ });
   ```

3. **`id` attributes inside a tile are duplicated across clones** — never rely on `getElementById` / unique-`id` CSS for tile internals. Use classes + `data-*` + `closest()` to scope to the clicked slide.
4. **Form-level init that mutates each rendered form** (Magento `uenc`/`form_key` injection, Shopware/Starweb re-init) can't be done with click delegation — it must run against the real form elements *after* the clones exist. Run it from **`on: { afterInit }`**, idempotently (a `data-*` guard), since Swiper fires lifecycle events again on `update` / breakpoint changes. See `references/add-to-cart-js.md`.
5. If a tile genuinely can't tolerate clones (e.g. a third-party widget that registers by id on init), set `loop: false` and note it — don't fight the clones.
6. **Third-party apps that lazily decorate tiles** (wishlist hearts, review badges — often via an IntersectionObserver that binds per element as it scrolls into view) usually work fine with clones without any help from you: each copy gets decorated when *it* becomes visible, so a heart may appear a beat late on a fast swipe. That's known-benign — verify once, note it, and don't burn time "fixing" it.

**afterInit vs delegation, in one line:** DOM-mutation/init that touches each form → `afterInit` (idempotent, scoped to `this.el`); click/change handlers → delegate from `document`.

## Mouse-wheel scroll — mirror the customer's slider, ask first

Some storefronts let the mouse wheel (or a trackpad's vertical swipe) move their product sliders sideways. When the customer's own slider does, the HR box should be able to do the same — but it changes how the page scrolls under the cursor, so it is **the operator's call, never a default**.

**1. Detect (Step 2).** On the pages where the customer's own product sliders live — usually the homepage and a PDP, not the category grid — run this in the browser. It reads the slider library's own config, skipping HR boxes:

```js
(() => {
  const own = el => !el.closest('[id^="hello-retail-"], [id^="aw-box-"]');
  const sel = el => el.id ? '#' + el.id : el.tagName.toLowerCase() + '.' + [...el.classList].slice(0, 3).join('.');
  const out = [];
  document.querySelectorAll('.swiper, .swiper-container, swiper-container').forEach(el => {
    const s = el.swiper;
    if (!s || !s.params || !own(el)) return;
    const mw = s.params.mousewheel;
    out.push({
      lib: 'swiper', slider: sel(el), version: (window.Swiper && window.Swiper.version) || null,
      mousewheel: s.mousewheel ? !!s.mousewheel.enabled : (mw === true || !!(mw && mw.enabled)),
      forceToAxis: !!(mw && mw.forceToAxis), cssMode: !!s.params.cssMode
    });
  });
  document.querySelectorAll('.splide').forEach(el => {
    const sp = el.splide;
    if (sp && sp.options && own(el)) out.push({ lib: 'splide', slider: sel(el), mousewheel: !!sp.options.wheel });
  });
  return out.length ? out : 'no Swiper/Splide slider found';
})();
```

No instance found but the slider looks wheel-scrollable (another library, or the instance isn't on the element)? Hover the slider and scroll the wheel in the Playwright browser: the slider moving while the page stays put means wheel scroll is on. A slider that only moves with a trackpad's *sideways* swipe or shift+wheel is a native scroll container — that's the `cssMode` route above, not this one.

**2. Ask.** When any customer slider reports `mousewheel: true`, ask the operator once with `AskUserQuestion` (header *Wheel scroll*), before building the shell (Step 4), naming what you found in the question:

> The shop's own slider `<slider>` on `<page>` scrolls with the mouse wheel. Enable mouse-wheel scroll on the Hello Retail recoms too?

Options: *Yes, mirror the shop's slider* / *No, arrows and drag only*.

No wheel-scrolling slider → don't ask, change nothing. Running without an operator to answer (as a subagent) → don't enable; put the question under OPEN QUESTIONS.

**3. On "yes" — the team method.** Three changes, all in `templateCode`, all called out in the diff:

1. **Swiper `"11.2.8"`** — the base template pins `"11.2.8"`, the Swiper 11 build Hello Retail serves; a design copied from an HR standard design may still pin `"6.5.6"`: bump it to `"11.2.8"`. Use no other 11.x version string. Only the first version a page requests is loaded, so the other boxes that can share these pages must move to `"11.2.8"` too — check their designs, and if they stay on `"6.5.6"`, say so instead of bumping this one alone.
2. **Root class `swiper`** on `#slider-{{ key }}`. The base template already has it. A copy that you bump from `"6.5.6"` still has `swiper-container`: rename it in the same change and say so in the diff.
3. **Add `mousewheel: true`** to the `_.util.swiper_slider(...)` options. Mirror the customer's own settings: if their slider reports `forceToAxis: true`, pass `mousewheel: { forceToAxis: true }` instead, so a vertical wheel over the box keeps scrolling the page as it does on theirs.

```js
_.util.swiper_slider("11.2.8", "#slider-{{ key }}", {
    loop: true,
    mousewheel: true,   // mirrors the customer's slider — operator approved
    // …existing slidesPerView / navigation / breakpoints / on: { afterInit } unchanged
});
```

After the push, check it on the rendered draft: hover the box and scroll the wheel — the slides move — then check the arrows, swipe and breakpoints still work on Swiper 11. A box with `cssMode: true` gets no `mousewheel` (Swiper ignores it there). → `${CLAUDE_PLUGIN_ROOT}/docs/wiki/cheat-sheets/recoms/general.md` § "Mousewheel / touchpad horizontal scroll"

## Prev/next arrows — match the storefront's native nav

The `.swiper-button-prev/next` arrows are the **one** slider-shell element the site's theme CSS does *not* style — so default Swiper arrows (white circle, shadow, 0.5 opacity) almost never match the shop. Tuning them in the base scaffold's arrow rules is fine (this is shell CSS, not tile CSS — it does not violate the "don't author tile CSS" rule below).

During survey, find the storefront's own carousel/slider nav and copy its look — the *Survey the shop's own sliders* snippet (`placement-snippets.md`) returns each slider's `prev` / `next` selector with its computed size, background, border, radius, colour and shadow. Common selectors: `.carousel-prev` / `.carousel-next`, slick `.slick-arrow`, splide `.splide__arrow`. Read computed styles (width/height, background, border, border-radius, color, box-shadow) plus the `:hover` rule from the stylesheet, then mirror them.

To match the glyph exactly, override Swiper's icon font with the native character:

```css
#hello-retail-{{ key }} .swiper-button-prev::after,
#hello-retail-{{ key }} .swiper-button-next::after { font-family: inherit; font-size: 14px; font-weight: 300; }
#hello-retail-{{ key }} .swiper-button-prev::after { content: "‹"; }
#hello-retail-{{ key }} .swiper-button-next::after { content: "›"; }
```

**Match native *behaviour* at mobile widths too, not just the look.** Most themes hide their carousel arrows below a breakpoint and rely on swipe — and the base scaffold's 40px overlaid arrows cover a huge share of a phone-width tile (~29% of a 140px tile). Check what the storefront's own carousels do at mobile widths during the survey; when they hide their nav, hide yours at the same breakpoint:

```css
@media (max-width: 1023.98px) {  /* use the theme's own breakpoint */
	#hello-retail-{{ key }} .swiper-button-prev,
	#hello-retail-{{ key }} .swiper-button-next { display: none; }
}
```

Touch drag keeps working — Swiper handles swipe regardless of the arrows.

## Minimum product count — a guard in the design

Recommendation algorithms have **no "minimum number of products" setting**. Steps only fill up to the box's product count, a box with fewer products simply renders fewer, and an empty step list reads back as a default Top products box — so neither the algorithm nor the general settings can hide a box that came back short.

The standard fix is in the design: wrap the design's markup **and** its `<script>` in a size check, on the shared design, placed after the `{% input %}` captures:

```liquid
{% if products.size >= 4 %}
<div id="hello-retail-{{ key }}">
	…
</div>
<script>…</script>
{% endif %}
```

- **The threshold is the operator's call** — ask for it; `4` is only the example.
- **Saving the design drafts every box that uses it** (Step 7) — name them in the hand-off.
- **The empty placement div keeps the theme's own padding** when the box is hidden.
- This counts the **recommended** products. Hiding a category box on categories with few products of their own is a different condition, built into the placement selector (`mcp-flow.md` → *Hiding a category recom*).
- Call the wrap out in the diff — it adds a block around the scaffold.

## Box-shell parity — width and headline

The wrapper `#hello-retail-{{ key }}` and its `<h2>` are shell elements the theme knows nothing about — left bare, the box renders **full-bleed** with an oversized default heading while every sibling section sits inside the theme's content container. Two survey-driven fixes (both shell work, sanctioned like the arrows):

- **Width — prefer placement over copying a class.** A recom design is reused across boxes and domains; hardcoding one site's container class name (e.g. `class="container"`) into `templateCode` bakes in an assumption that breaks on a different theme with a different (or no) class of that name. The correct fix is almost always a **placement** change, not a template change: find the theme's own container element that already wraps sibling content on the target page (a `<div class="container">` or equivalent), and point the box's placement (`recoms_updatePlacement`) at an element *inside* that container — `insertMode: PREPEND`/`APPEND`/`BEFORE`/`AFTER` on something already wrapped — so the wrapper becomes a real DOM child of the theme's own container instead of imitating it. Only fall back to adding a class or replicating width values inside `templateCode` when no such container element exists anywhere reachable near the target placement (rare, and call it out as a shell-side exception, not the default). When the page markup makes the right container hard to spot (a page builder like Elementor nests width into per-widget column classes instead of one obvious wrapping element), the fast, reliable shortcut is to measure an **existing live HR box already on the same page**, if one exists: read its rendered `left`/`width`, walk its ancestor chain for the real container element it sits inside, and target your placement at that same element — don't conclude "no container found" from static inspection alone, and don't copy its class name onto your own wrapper.
- **Headline:** give the `<h2>` the theme's native section-heading classes (e.g. `class="h4 section__heading"`) so it matches the computed size/weight of the page's other section titles instead of the browser's default `h2`. Compare computed `font-size`/`font-weight` against a native section heading to confirm. (`{% input headline %}` stays — the classes go on the `<h2>`, the text stays a dashboard field with no default-value syntax.)

## Theme CSS that doesn't reach the slider — the sanctioned scoping exception

"Theme CSS styles the tile" holds only for rules that can actually *match* the tile inside the slider. Two classes of theme rules can't:

- **Ancestor-scoped rules** — e.g. `.main-products-grid .js-quick-add { width: 38px; … }`. The slider isn't inside `.main-products-grid`, so the rule never applies to your tiles even though the markup is identical.
- **Media-scoped variant classes** — e.g. a `mob:` icon-only variant defined only under `@media (max-width:1023.98px)` with the `desktop:` counterpart both media-scoped *and* ancestor-scoped. Result: the tile looks right at one width and silently breaks at another (a quick-add button rendering as a full-width text button on desktop while icon-only on mobile).

Diagnose by fetching the theme's stylesheet and locating the rules that style the affected element on the native grid, then checking their ancestor selectors and `@media` conditions against the slider's actual position and the affected width. When a rule provably can't reach the slider, **restate it verbatim, rescoped to `#hello-retail-{{ key }}`** — copy the exact values from the theme (or from the same site's Search design, whose `resultStyles` override region usually solved the identical problem already). This is the exception to "don't author CSS": you're not inventing styling, you're re-delivering the theme's own values past a scoping boundary. Never invent values, and call the ported block out in the diff.

## CSS — do not author it

**`{{ CUSTOM_STYLING_BLOCK }}` stays empty.** A recom slider is injected **into the live storefront**, so the customer's own theme CSS already styles the tile — *provided* the tile skill preserved the tile's classes and structure verbatim (it does). Writing CSS (overriding ratios, clamps, badge positions, heights) is the exact thing that breaks tiles. The base scaffold already handles slider/tile height (`.hr-product { height: 100% }` + `.swiper-slide { height: unset !important }`).

> **Search is no different.** The tile skill authors no CSS for any surface; the Search shell merely has its own sanctioned edits for the overlay's base CSS. You tell the tile skill **`target surface = recom`** when you invoke it (SKILL.md Step 3) so that it emits the fixed texts as `{% input %}` blocks — the same mechanism as `{% input headline %}`, so they need no declaration anywhere and simply appear as dashboard fields — and `templateStyles` goes back unchanged. The tile skill's cell-level PARENT HOOKS go on the `.hr-product` cell, container hooks on the `#hello-retail-{{ key }}` wrapper (scope classes only, never width or layout classes).

**If the tile genuinely looks broken inside the slider** despite identical structure: first check whether it's the scoping problem above — a theme rule that can't reach the slider, fixable by restating the theme's own values (see *Theme CSS that doesn't reach the slider*). Only when it is **not** a provable scoping gap: do **not** invent CSS. Add a NOTES / MISSING DATA line describing what looks off and which selector, and let the operator decide whether to add a targeted rule by hand. Flag, don't fix. See `${CLAUDE_PLUGIN_ROOT}/docs/wiki/cheat-sheets/recoms/layout-troubleshooting.md`.
