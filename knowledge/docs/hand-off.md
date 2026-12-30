# Handing a build off

**The rule: a build ends with a hand-off the operator can act on and, where the plugin has the
`customer-handoff` skill, a record that outlives the chat.**

Shared by the developer skills; the feed and QA skills use *The record*. The stage name and what each product adds (dashboard fields to
fill, placement divs, capture-back) are in the skill's own hand-off step.

## In the hand-off message

1. **MISSING DATA again**, when the list is not empty — yours and everything the tile skill
   flagged.
2. **What is a draft and who publishes it.** Name the design and every box, page or config that
   is in REVIEW / DRAFT, and say that the operator publishes it in the My Hello Retail
   dashboard. Neither the MCP nor you can.
3. **A provenance line for every workaround** you wrote or ported: its root cause and the
   condition for removing it ("price-sync JS works around the feed pinning one market — delete
   once the feed is corrected"). Operators may ask for code comments to be stripped, so this is
   where that knowledge survives.
4. **A short build retro**, two to four bullets, in chat only: how many diff / approval rounds
   it took, what the operator corrected (categories, not quotes), and whether anything was
   passed on for the plugin (*Learnings for the plugin* below).

## Learnings for the plugin

Something this build taught that the next build needs (a recipe confirmed or corrected, a new
pattern for a widget, a defect in a base template) belongs in the plugin's own files. **Never edit
the files under `${CLAUDE_PLUGIN_ROOT}`:** that is the installed copy, and the next plugin update
overwrites it without a warning.

- **The working folder is a checkout of the plugin repository** (it has `knowledge/` and
  `scripts/`): show the exact edit and, after the operator's approval, make it under `knowledge/`.
  Then run `npm run sync`. The operator commits it.
- **Everywhere else:** after the operator's approval, send the exact edit to the plugin team with
  the `plugin-feedback` skill: the file, the section, the new text. Not sent → put it in the
  hand-off message.

Write it without customer names, domains or UUIDs: platform, theme, variant and date are enough.

## The record

What goes on record: the provenance lines, MISSING DATA, the keys, a QA run's verdicts and fix
plan, and every customer-specific decision. Look for `customer-handoff` in your skill list — it
ships in the `hello-retail-staff` plugin and not in `hello-retail`.

- **It is there:** run it in **record mode**, with the stage the calling skill names. It is
  mandatory: do not ask whether to, and do not skip it. It writes the customer's living hand-off
  document under `output/handoffs/` (local for now).
- **It is not there:** no hand-off document is written, and nothing is to be installed. The
  hand-off message, or the QA report, is the record: check that it carries everything named
  above, then go on. Do not report the missing skill as a gap.

## Then

- **Offer self-QA on the draft straight away** — do not wait for publish. The skill's own step
  names the QA skill and the two passes (rendered and code). Fixes go through the same diff →
  approval → draft loop (`design-writes.md` in this folder); at most **two** fix rounds, then
  report the rest as operator items.
- **Close the browser last** — `browser-login.md` in this folder → *Close the browser when the
  work is done*. Also when the build stopped midway.
