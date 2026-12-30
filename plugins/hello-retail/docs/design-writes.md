# Writing a design through the MCP — read, diff, approval, draft, read back

**The rule: nothing reaches a customer's configuration until the operator has seen the diff and
said yes, and what is written is always a draft that the operator publishes in the dashboard.**

Shared by `search-developer` (`search_updateDesign`), `recom-developer`
(`recoms_updateDesign`) and `pages-developer` (`pages_updateDesign`), and by their settings
writes (filters, sorting, algorithm, placement, crawl config, page configs, field indexing). The
tool names, the fields and what each product adds are in the skill's own steps and, where it
has one, its `references/mcp-flow.md`.

`newsletter-developer` is different — an edit lands in place, with no draft — and has its own
write rules.

## The sequence

1. **Read first, whatever the state.** Call the `get*` tool for the design the operator named —
   LIVE, REVIEW, internal review or archived. Do not branch on the state to decide whether to
   read. What you read is the base you modify in place; nothing is regenerated from memory or
   from a template. For a recommendation or Pages design, also check which websites use it —
   *Is the design used on more than one website?* below.
2. **The payload spills to a file — never read it whole.** A real design is tens of KB and
   exceeds the tool-result limit. Extract each field to a file in the session's scratch folder
   (`jq -r .<field> <spilled file> > <field file>`) and keep an untouched copy of each for the
   diff.
3. **Edit only the regions the skill owns**, with tools that leave the rest byte-identical (the
   skill's own scripts, targeted `sed` / `python` replacements). Every new CSS rule goes into the
   stylesheet field, never into the markup — *Each language in its own field* below.
4. **Show the diff.** Only the changed regions, labelled by field, against the untouched copy.
   Offer the full files on request; never paste a whole field unasked. Before you show it, run the
   field check in *Each language in its own field* on the markup file you are about to send, and
   the checks in *Comments, carriage returns and input names* on every field you will send.
5. **Ask — the `Push` gate.** `AskUserQuestion`, header `Push`, exactly two options: *Push as
   draft* / *Don't push*, plus the automatic *Other* for changes. Nothing else: no third option,
   no tool names or steps in the option descriptions, and neither option recommended — the
   choice is the operator's.
   - *Don't push* ends the build without a write.
   - *Other* carries a change: make it, show the new diff, ask again.
6. **Write only the fields you changed**, as raw HTML / Liquid / CSS / JS. A field you did not
   touch is left out of the call so it cannot be clobbered. Never HTML-entity-escape a field:
   `&lt;div&gt;` saves without an error and renders as literal text on the storefront.
7. **Read back.** A successful call proves nothing about what was stored. Re-fetch with the
   `get*` tool, extract the written fields (step 2 applies) and `diff` each against the local
   copy you sent. Whitespace the platform changes on save (a trailing newline, dropped blank
   lines — `diff -wB` ignores them) is not a difference; anything else is. A field that had
   carriage returns is compared with them stripped (*Carriage returns do not survive a write*
   below). Spot-check that one field you did not write is unchanged. This applies to
   Search, recommendations and Pages alike. A check in the browser comes on top of it and does
   not replace it: a rendered page does not show that every line was saved. Pages: not verified
   after three attempts → report the write as **not applied**.
8. **Tell the operator what is now a draft** — the design, and every box, page or config the
   write drafted — and that **they publish it in the My Hello Retail dashboard**. The MCP cannot
   publish, and neither can you.

## Is the design used on more than one website?

Recommendation designs and Pages designs belong to the company, not to one website. Saving one
creates a draft of every LIVE box or page that uses it, **on all of the company's websites**. A
Search design belongs to one search config, so this check does not apply there.

Check it when you read the design, before you build anything:

1. `website_getInfo` gives the `companyId`; `website_listForCompany` gives the company's websites.
2. For each website, call `recoms_list` (recommendations) or `pages_listConfigs` (Pages) and
   collect every box or page whose `designKey` is the design you will edit.
3. **Used on more than one website → flag it to the operator straight away**: name each website,
   say whether it is PRODUCTION or TEST, and list its boxes or pages. Ask whether the change is
   meant for all of them. If it is for one website only, copy the design (`recoms_copyDesign` /
   `pages_copyDesign`), point that website's boxes or pages at the copy, and edit the copy.
4. **Repeat it in the `Push` question itself**, because the operator may see only the question:
   "This design is also used on shop.example and shop2.example. Pushing creates drafts there too."
5. A website you could not read is named as *not checked*. Never report it as not using the design.

The same goes for `pages_updateDesignFilters` and `pages_updateDesignSorting`, which change the
same shared design.

## Each language in its own field

A design has one field per language, and each change goes into the field for its language:

| Product | Markup (HTML / Liquid) | Stylesheet (CSS) | Script (JS) |
|---|---|---|---|
| Pages | `templateHtml` | `templateCss` | `templateJs` |
| Search | `resultTemplate`, `inputTemplate` | `resultStyles` | `initializationCode` |
| Recoms | `templateCode` | `templateStyles` | — (scripts live in the markup) |

**CSS goes only in the stylesheet field** — a new rule in the section that already styles the
element (`${CLAUDE_PLUGIN_ROOT}/docs/wiki/base-templates/foundation-rules.md` → *Writing the CSS
itself*). Never a `<style>` block in the markup, not even "just for the new rules": it is not in
the stylesheet the next build reads and edits, it is not part of the CSS diff the operator
reviews, and it is rendered again with every product list. The stylesheet field takes the same
Liquid as the markup, so CSS that needs a design token or Liquid value still belongs there.

Field case (2026-11): a Pages build added its new rules as a `<style>` block at the end of
`templateHtml` instead of in `templateCss`. The mistake is easiest to make when the diff
for a write contains only markup changes plus "a few rules" — the rules then ride along in
the one field already being edited.

**Before the diff, check the markup file you are about to send:**

```bash
grep -n -i '<style' <markup file>     # must print nothing
```

A hit is CSS in the wrong field: move the rules into the stylesheet file, then show the diff.
If the `<style>` block was already in the design you read, tell the operator and move it as part
of this change — a markup field that carries a `<style>` element is never sent as it is. Where
the plugin ships hooks (the staff plugin, in Claude Code) one denies such an `*_updateDesign`
call; everywhere else nothing stops the write, so this check is the only guard.

## Comments, carriage returns and input names

### No explanatory comments

Do not add explanatory comments to a design field — template, stylesheet or initialization code.
This is a team rule. There is no build step: what is stored is what ships on every page view. The
search stylesheet is injected into a `<style>` element verbatim, so CSS comments are not stripped
either. Newsletter Content designs are the exception: they only feed the image renderer and are never
seen outside Hello Retail.

### Carriage returns do not survive a write

MCP design writes strip raw carriage-return characters from the parameter text. A CRLF field —
many older search initialization codes are CRLF — comes back LF-only, so it cannot round-trip
byte-exact. Writing `\u000d`-style escapes does not work either: never use escape sequences to
"fix" it.

Before a design write, count the carriage returns in each field file you will send:

```bash
tr -cd '\r' < <field file> | wc -c
```

If the count is not zero, send the field LF-only, and in step 7 run the usual comparison on the text
with the carriage returns stripped:

```bash
tr -d '\r' < <expected file> | diff -wB - <readback file>
```

Warn the operator, with the diff, that the dashboard diff against LIVE will show every line of
that field as changed.

### Input variable names: no digits

Design input variables — `{# text name = "…" #}`, `{# color … #}`, `{# boolean … #}`,
`{# choice … #}` — must have names without digits: a declaration like
`{# text text_stock_1 = "…" #}` broke the template. A plain `{% assign text_stock_1 = "…" %}` is
not affected. Name by meaning (`text_stock_sold_out`), and check the `{# … #}` names you added for
digits before a write:

```bash
grep -nE '\{# \w+ \w*[0-9]' <field file>     # no hit may be a name you added
```

## Check before you report

- [ ] The diff of the changed regions was shown, labelled by field, with the full fields offered.
- [ ] Recommendations and Pages: every website of the company was checked for the design, and use
      on more than one website was flagged before the build and in the `Push` question.
- [ ] The `Push` answer came before the write.
- [ ] Every written field was read back and compared with the copy that was sent, Search included.
- [ ] Only the changed fields were written, raw, as a draft; nothing was published.
- [ ] Every CSS change is in the stylesheet field; the markup field has no `<style>` element.
- [ ] No explanatory comments were added to any field.
- [ ] A field with carriage returns was sent LF-only, read back with them stripped, and the
      operator was warned that the dashboard diff against LIVE shows every line changed.
- [ ] No new `{# … #}` input variable name contains a digit.
- [ ] The operator was told what is a draft and that they publish it in the dashboard.
- [ ] Nothing was written to disk beyond what *What never happens* allows.

## When a call fails

A read, create or write that errors is reported **once**, and the build stops there. No retry
loop. What to offer instead (an inline copy-paste of the full files, or nothing) is in the
skill's own step.

## Settings that are written as whole lists

Filters, sorting, an algorithm's steps and filters, and a crawl config are **replaced in full**
by their `update*` tool. Read the list with its `get*` first and send back everything you keep,
or the entries you left out are dropped without an error. Show current → new and wait for a
go-ahead, exactly as for a design.

## What never happens

- **No publish, archive, delete or lock.** Those stay with the operator in the dashboard.
- **No write without the `Push` answer**, and no write "to save time" before the diff was shown.
- **No customer output on disk** beyond the session's scratch files. Two exceptions, each with
  one destination: evidence screenshots in `QA/screenshots/` (gitignored, where the Playwright
  servers already write — never the repo root, never committed), and the customer's hand-off document that `customer-handoff`, where the plugin has it, writes
  under `output/handoffs/`.
- **Nothing is written into `${CLAUDE_PLUGIN_ROOT}/docs/wiki/base-templates/`.** Those files are
  the team's shared base.
