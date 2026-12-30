---
source: field
verified: 2026-09-25
---

# Foundation rules — extend the base, never rewrite it

> **The rule:** unless the operator explicitly tells you to, **do not rewrite the existing CSS, Liquid/HTML, or JS foundation** of a base template. Work inside it: change a value in the CSS rule that already styles the element, add what is missing where it belongs, and leave the rest alone. If the request genuinely can't be satisfied without altering the foundation, **stop and ask the operator for approval first** — name what has to change and why, and offer the additive alternative.

This applies to every skill that builds a customer design on top of a default design — whether that design comes from the MCP (every Search variant via `search_createConfig`, Recommendations standard designs via `recoms_listDesigns`) or from the files kept in `docs/wiki/base-templates/` — `search-developer`, `pages-developer`, `recom-developer`, `triggered-email-developer`, `newsletter-developer` — and to the per-customer designs those skills push back through the `hello-retail` MCP. For `pages-developer` the design it fetches is the foundation, and *Writing the CSS itself* governs its `templateCss` just the same.

## Why

1. **A roughly identical template foundation across all customers is a team requirement.** Every D&TS engineer can open any customer's design and recognise it; upstream changes to the base can be propagated; QA checklists assume the same structure. A per-customer rewrite makes the design a one-off nobody else can maintain.
2. **The base CSS styles chrome you can't see while you build.** `search.css` is ~1,300 lines, and most of it is *not* about the product tile: filters and filter dropdowns, the selected-filter counts, the price range slider, sorting, the results header and subtitle, the content/link-content column, the close button, animations, mobile tabs, breakpoints. Much of that markup only appears once a real query runs with filters configured — so a "cleaner" rewritten stylesheet looks fine in a first screenshot and is missing the filter styling entirely.
3. **One element, one rule, in one place.** A stylesheet with every change piled up at the end, repeating selectors the base already has, is hard to read: nobody can tell which rule is live. A changed value in the existing rule is a one-line diff.

**Field case (2026-08-03).** A Search build reworked `resultStyles` wholesale to hit a specific design. The tile looked right; the filter styling was broken, because the base rules that styled the filter chrome were gone. The same build kept the Liquid and JS untouched and those were fine. Drafting a search without a specific design ask did *not* trigger the rewrite — the trigger is a strong, specific styling request.

## What counts as "the foundation"

| Surface | Foundation (read-only by default) | Where your work goes |
|---|---|---|
| Search | `search.css` HR scaffold rules (values in the rule of an element you are styling may change, see *Writing the CSS itself*) + the `{# text/color/boolean … #}` parameter block; everything in `search.liquid` outside the tile slot (the `{% else %}` branch of the banner check) (`captured_filters`, `hr-results`, banner branch, content branch, `hr-close`); the `search.js` scaffold (`open_overlay`/`close_overlay`/`fix_links`/render functions) | The tile slot (the whole `{% else %}` branch, replaced by the customer's tile), parameter **values**, new customer inputs in their own section ([below](#adding-customer-specific-inputs)), the sanctioned `resultStyles` edits, and selector/interactivity wiring appended in `search.js` |
| Recommendations | `recom.css` scaffold (same exception); the swiper scaffold + init structure in `recom.liquid`; the banner branch | The `{{ TILE_BODY }}` slot, `breakpoints`/version/`loop` tuning, the `afterInit` hook, delegated handlers |
| Triggered emails / newsletter | The parameter block, the section skeleton (which sections exist, related-products, `{% break %}`, voucher, `cart_url`), and the variable names | Styling of the existing sections and the product-tile content — restyle, don't restructure |

Parameter **tokens** are foundation; parameter **values** are yours. Change `{# text product_tile_width = "214" #}` to `"290"` — never rename or delete the token.

## Adding customer-specific inputs

A customer design sometimes needs inputs the base doesn't have. For example, when replicating a shop's tile you may make an element's text editable in the design editor. Search and Pages declare their inputs as `{# text/boolean/color/number/choice … #}` lines. Keep new ones apart from the base's:

1. **Put them in a new section** directly below the **last** base declaration, in the field that uses them (`resultTemplate` for markup, `resultStyles` for CSS). Leave **one empty line** between the last base declaration and the new `{# section … #}` line, so anyone can see where the base ends and the customer additions begin.
2. **Name the section after its context**, in English, written like the base's own sections (`General`, `Colors`, `Texts`): `{# section Product tile #}`, `{# section Campaign banner #}`. One section per context; add to it rather than opening a second one for the same thing.
3. **Name each input after its role, in English and snake_case**: what the element is, not what it currently says, e.g. `tile_badge_new_text`, `tile_usp_text`, `tile_sold_out_label`. The **value** is the customer's own text in the shop's language; only the name is English. Check the name isn't already declared anywhere in the design.
   No digits in the name: a digit broke the template (`${CLAUDE_PLUGIN_ROOT}/docs/design-writes.md` → *Input variable names: no digits*).
4. **Never mix them into the base block.** Don't insert customer inputs between base declarations, and don't move base declarations into your section.

```liquid
{# boolean product_grid_layout = false #}

{# section Product tile #}
{# text tile_badge_new_text = "Nyhet" #}
{# text tile_usp_text = "Fri frakt" #}
```

JavaScript can't read these inputs. When a script needs one, render it into a `data-*` attribute on a wrapper element and read it from there (`search-developer` → `references/layout-options.md` has a worked example).

Recommendation designs are different: `{% input headline %}` is the only input field. The MCP cannot fill in input values, so every other text is written in the design itself — with a Liquid `case` or a JavaScript object when the design serves several languages. This section doesn't apply to them.

## How to extend instead

- **CSS: change the existing rule, or add a new one in the section it belongs to.** Never a pile of overrides at the end of the file. → *Writing the CSS itself*
- **Never delete a base rule or a selector** to get your way. Reach for `!important` only when a base `!important` forces it, and say so in the diff.
- **Never reformat, reorder, dedupe, or "tidy" base rules.** A whitespace-only reflow of a 1,300-line stylesheet makes the real change unreviewable, and that is where deletions hide.
- **Never regenerate a whole field from scratch.** `resultStyles` / `resultTemplate` / `initializationCode` / `templateCode` / `templateStyles` are always *modified in place* from what the MCP read returned.
- **In Liquid, add markup inside the slot** — don't restructure the surrounding blocks to make the tile fit.
- **In JS, add functions and bind them at the documented call sites** (e.g. after every `fix_links`) — don't refactor or re-order the base scaffold.

## Writing the CSS itself

The rules above say what you may touch. These three say how the CSS you add should read. They hold
for every stylesheet we author — `resultStyles`, `templateStyles`, `templateCss` — and for the base
templates themselves when the team edits those.

### 1. Reach for an existing rule before writing a new one

Where a rule already exists that can be extended — a declaration added to it, or one taken out — to
reach the result you want, that beats adding a second rule for the same selector. Two rules for one
element is how a stylesheet ends up declaring the same property twice, and the next reader cannot
tell which one is live.

**Never re-declare something that already holds.** If the base already sets `font-size: 14px` on
that element and 14px is what you want, write nothing. A rule that restates a value already in
effect is invisible in the render and misleading in the diff — it reads as a decision when it is a
no-op.

**This holds for base rules too.** The element you are styling already has a rule in the base →
change the value there, or add the declaration to it. A design input that controls the value
(`{# color … #}`, `{# text … #}`) → change the input instead. It needs no separate approval: the
changed lines are in the diff the operator approves anyway. The limits:

- **Only the declarations the request needs.** The rest of the rule stays as it is.
- **The rule also styles something you should not change** (a shared selector, all buttons at once) →
  add a separate rule for your element right after it.
- **Never delete a rule, rename a selector, or rewrite, reorder or reformat a block.** That is a
  foundation change (*When the foundation really does have to change*).
- **Check the result in the browser.** A value in the base rule can still lose to a more specific rule
  or a media query further down: change it there too, instead of adding a third rule.

### 2. Put related rules together

A new rule goes next to the rules that already style the same element or the same part of the UI.
The base stylesheets are already sectioned this way — `search.css` carries `/* Products */`,
`/* Header - Logo */`, `/* Filter section */`, `/* Initial Content */` — so there is nearly always
an obvious home. Tile styling belongs with the tile styling; a filter override belongs with the
filter rules.

This is what keeps a 1,300-line stylesheet navigable: everything about one section is in one place,
and whoever changes the tile next finds all of it without grepping the file. No section fits → put
it at the end and say so in the diff, rather than inventing a section.

Moving an existing rule to make room is not grouping — it is a reorder, which the rules above
forbid. Insert; never rearrange.

### 3. Comments only for something out of the ordinary

[Comments in the code you add](#comments-in-the-code-you-add) applies: normal CSS gets no comment. A value that looks wrong but is deliberate, a workaround for a theme or browser bug, or a rule that exists to defeat a specific `!important` gets one short line.

Section banners are a different thing and stay — the base files use them as structure, and rule 2
depends on them. Keep every comment the base already has, and match the existing style when a new
section is genuinely needed.

## Comments in the code you add

The base's own comments stay as they are.

These rules hold for design fields (Liquid, CSS and JS), Newsletter Content designs and feed transforms. **Triggered Email designs get no comments at all**: their HTML lands in the recipient's inbox.

- **No comment by default.** If the code is basically obvious, write none. Don't restate what a line does, narrate the steps, or say where a value came from.
- **Comment only what a reader would otherwise get wrong**: a value that looks like a bug but is deliberate, a workaround for a theme or browser quirk, a dependency the code doesn't show.
- **Keep it to one short line: "Doing X because Y."** Two lines only when really necessary; anything longer belongs in the hand-off or the PR, not the code.
- **Comments in this plugin's code examples are for you.** Leave them out when you copy the code, unless one meets the rules above.

```js
// Don't:
// This function loops through every product tile on the page, reads the data-id from
// the link, collects the IDs into an array and calls the quick-shop endpoint, because
// the product feed does not include labels, so we have to fetch them separately.

// Do:
// Labels aren't in the feed, so fetch them from the storefront.
```

The tile Liquid from `tile-extractor` stays comment-free, per that skill's own rule.

## When the foundation really does have to change

Some requests need more than a changed value or an added rule — a base block has to go, the required layout contradicts the base grid, a base handler swallows the event you need. Then:

1. **Stop before editing.** Don't do it and mention it afterwards.
2. **Tell the operator exactly**: which file/field, which rule or block, what the request needs, and why a changed value or an added rule can't reach it.
3. **Offer the additive alternative** you'd otherwise ship, and what it compromises.
4. **Wait for an explicit go-ahead.** No answer → ship the additive version and flag the limitation in MISSING DATA.

The developer skills ask step 4 as a multiple-choice question — `AskUserQuestion`, header `Foundation`: *Use the additive alternative* / *Alter the named base rule*, neither marked as recommended, because the choice is the operator's.

Edits already sanctioned by a skill (documented in its `references/`) don't need this — they *are* the approved deviations, e.g. Search's reset-block removal, TILE FILL rule, `product_tile_width` match, gutter-padding strip, `text-align` removal, fixed-column grid override, and the self-contained tile CSS block on CSS-in-JS storefronts. Everything outside those lists needs approval.

## Self-check before you show the diff

- [ ] **Diff against the base, not just against your intent.** Every base selector/rule/function present before your edit is still present. A changed base rule differs only in the declarations the request needed.
- [ ] Your changes read as **changed values plus additions** — not as a rewritten file. No selector has a second rule that only overrides the first. Each addition sits in the section that owns those elements, and no base rule moved to make room for it.
- [ ] Comments only for something out of the ordinary, one short line each, two at most. None in Triggered Email designs.
- [ ] Any customer-specific inputs sit in their own English-named `{# section … #}`, one empty line below the last base declaration, with English role-based names.
- [ ] **No chrome CSS deleted:** filters, filter dropdowns, selected-filter counts, range slider, sorting, results header/subtitle, content column, close button, animations, mobile tabs, breakpoints.
- [ ] **Rendered chrome QA** with filters and sorting actually configured: open a filter dropdown, select a value, check the count badge and clear-filters button, drag the price slider, switch sorting. Filter markup renders from `captured_filters` + JS, so an unconfigured design never shows it — configure first, then look.
- [ ] Any foundation change that survived is one the operator explicitly approved, and the diff says so.

## Related

- [base-templates.md → Editing rules](./base-templates.md) — rules for changing the *base itself* (a different job from a per-customer build)
- [search/README.md](./search/README.md) · [recoms/README.md](./recoms/README.md) · [triggered-emails/README.md](./triggered-emails/README.md)
- `search-developer` → `references/shell-structure.md` — the full list of sanctioned `resultStyles` edits
- `search-developer` → `references/filter-sorting.md` — where the filter markup lives, and the full list of base-owned filter/sorting selectors (the option lists are platform-rendered, so their CSS looks orphaned in `search.css` — it isn't)
- `recom-developer` → `references/slider-structure.md` — "Swiper init — tune, don't rewrite"
