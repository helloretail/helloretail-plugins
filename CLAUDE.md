# helloretail/helloretail-plugins — notes for Claude Code

This repository is a Claude Code **plugin marketplace**. There is no application here: the
content is Markdown skills, JSON manifests, Liquid templates and a few shell scripts.
Node.js is used only for `scripts/validate.mjs` and markdownlint.

## Where things are

- `.claude-plugin/marketplace.json` — lists every plugin (`source` = `./plugins/<name>`).
- Three plugins, two integration models. `plugins/hello-retail/` and
  `plugins/hello-retail-staff/` are the **managed** ones — designs Hello Retail hosts and
  renders, written through the MCP as REVIEW drafts. `hello-retail` is for customers and their
  developers; `hello-retail-staff` is for Hello Retail's own team. They are built from one
  source (`knowledge/`, below): the same wiki and docs, and the same text for every skill
  both have. `hello-retail` leaves out the six skills only staff can run — `customer-handoff`,
  `support-debugging`, `feed-migration`, `shopify-legacy-to-v2`, `customer-analytics-report`,
  `browser-login` — and ships no Playwright server and no hooks: its browser is Claude in
  Chrome, and the plugin directory refuses command hooks.
  `plugins/hello-retail-rest-api/` is the **unmanaged** one — pure documentation of the public
  REST APIs (`core.helloretail.com/serve/…`) for a customer's own frontend; it builds no design
  and writes no configuration, so the draft-only and dashboard-automation rules below do not
  apply to it. Keep the two models separate: a REST endpoint's behaviour is never documented in
  a managed plugin, and a Liquid design is never built from the unmanaged one.
- `knowledge/` — the source the managed plugins are built from, edited once: `wiki/` (the
  knowledge base, the source of truth), `skills/<skill>/SKILL.md`, `docs/` (behaviour the skills
  share, e.g. `browser-login.md`), `hooks/` (`hooks.json` and its scripts), `AUTHORING.md` (the
  skill playbook), and `plugins.json` (which plugins are built, which skills each leaves out, and
  whether it carries `hooks/` — only `hello-retail-staff` does).
- `plugins/hello-retail/`, `plugins/hello-retail-staff/` — the managed plugins. Edited in place:
  `.claude-plugin/plugin.json` (name == directory, semver `version`), `.mcp.json`, `README.md`,
  `changelog.d/`. **Generated, never edited:** `skills/`, `docs/` (including `docs/wiki/`) and,
  in `hello-retail-staff`, `hooks/` — `GENERATED.txt` in each plugin says so. `hello-retail` has
  no `hooks/` folder, and the sync check fails if one appears.
- `scripts/sync-plugins.mjs` — copies `knowledge/` into each managed plugin (`npm run sync`).
  The copy is plain; the only rewrite is the plugin's own name in tool and skill names
  (`plugin_hello-retail_…`, `hello-retail:<skill>`) for a plugin that is not `hello-retail`.
  `npm run sync:check`, part of `npm run check`, fails when a generated folder differs.
- `scripts/validate.mjs` — the checks CI runs. Run `npm run check` before proposing a PR.
- `scripts/wiki-lint.mjs` — the wiki's gate. Content checks run on `knowledge/wiki/`: provenance
  frontmatter on every page, customer-identifiable data. Links, orphans and the wiki paths skills
  name are checked in each plugin's copy, against that plugin's own skills. Part of
  `npm run check`; its `LEVELS` table records which checks are still warnings.
- `PLUGIN-TEMPLATE.md` — the canonical plugin layout, file templates and conventions. Scaffold
  a new plugin from it, and keep it current when a structural convention changes.
- `scripts/changelog.mjs` — folds `changelog.d/` fragments into a `## <version>` section of
  `CHANGELOG.md` and reads it back for the Release workflow. `CHANGELOG.md` holds released
  versions only, per plugin. Never edit it by hand.
- `scripts/changelog-lint.mjs` — gate on the release notes: fragment format, and that
  `CHANGELOG.md` has no `## Unreleased` section. Part of `npm run check`.

## Rules to apply when editing

- A skill, a wiki page, a shared doc or a hook is edited under `knowledge/`, never under
  `plugins/hello-retail*/`. Then run `npm run sync` and commit the source and both copies
  together. An edit made in a generated folder is overwritten by the next sync and fails CI
  before that.
- The managed plugins carry the same text. Do not write a customer or a staff variant of a
  skill; what differs between the two plugins lives in the files edited in place (`.mcp.json`,
  `plugin.json`, `README.md`).
- A skill only Hello Retail staff can run — it needs `internal_*` MCP tools or Hello Retail's own
  systems — is listed under `hello-retail` → `excludeSkills` in `knowledge/plugins.json`, so it
  ships in `hello-retail-staff` only. A skill both plugins carry never points at such a skill by
  path, and names it only as optional ("where the plugin has it"); what to do without it is
  written once, in `knowledge/docs/` (`hand-off.md` → *The record* for `customer-handoff`). A wiki
  page that names one says it is in `hello-retail-staff`.
- In `knowledge/`, write the plugin's name as `hello-retail` (`mcp__plugin_hello-retail_…`,
  `hello-retail:<skill>`); the sync puts each plugin's own name in its copy.
- Do not bump `plugin.json` → `version` by hand unless a specific version is wanted: the
  Release workflow bumps it after merge, with the level taken from the squash-merge title
  (`fix:` patch, `feat:` minor, `feat!:` / `BREAKING CHANGE` major). Write PR titles and commit
  subjects in that Conventional Commits form.
- Opening a PR: the body is `.github/pull_request_template.md` with `## What` and `## Why`
  filled in and the checklist kept — not a free-form `## Summary` / `## Test plan`, and not
  `gh pr create --fill`, which skips the template. The title is Conventional Commits, never
  GitHub's branch-name default (`Feat/pages skill fixes`). The **PR title & description** CI
  check fails on either.
- Skills are self-contained: a skill reads only files inside the plugin. Paths into the wiki
  are written `${CLAUDE_PLUGIN_ROOT}/docs/wiki/…`; cross-skill paths are `../<skill>/…` from a
  `SKILL.md` and `../../<skill>/…` from a file in `references/`. `npm run validate` fails when
  such a path does not resolve inside a plugin that carries the file naming it — a plugin may
  leave skills out (`knowledge/plugins.json`).
- SKILL.md frontmatter `name` must equal the skill directory; `description` is the trigger
  text the model matches on — write it as "when to fire", quoting phrases users say, and keep it
  under 1 024 characters.
- Never write customer-identifiable data (names, domains, UUIDs, screenshots, QA reports) or
  secrets into the repo. Use placeholders. `QA/` and `output/` are gitignored and rejected
  by validation if tracked.
- Shell scripts must pass ShellCheck at `warning` severity; keep them POSIX-ish bash with
  `set -euo pipefail`.
- Do not commit or push unless asked. Do not add a plugin to the marketplace that is not
  yet in `plugins/`.
- Internal working documents — backlogs, gap analyses, plans, review notes, meeting notes,
  anything written for the team rather than for the people who install the plugin — live in
  `internal/` (gitignored) and are never committed. The repository tracks only what ships or
  explains the plugin: `plugins/`, the root README and CONTRIBUTING, CI and `scripts/`.

## Release notes

Every PR that changes anything under `plugins/<plugin>/` also adds its entry as **a new file**
under `plugins/<plugin>/changelog.d/`, named after the branch: `changelog.d/wiki-provenance.md`.
A change under `knowledge/` changes both managed plugins, so it adds the entry to **both**
`plugins/hello-retail/changelog.d/` and `plugins/hello-retail-staff/changelog.d/` — the same
text, unless the plugins differ in what the user sees.
A PR that touches only root files (README, CI, scripts) needs no entry.

**Never edit `CHANGELOG.md`.** The Release workflow owns that file: on merge it folds every
fragment into the version it publishes, deletes the fragments, and passes the assembled section
to `gh release create`. A fragment is a new file, so two PRs open at the same time never conflict
over it — and it is tied to the version that releases it, which a note written into
`CHANGELOG.md` directly is not. `CHANGELOG.md` has no `## Unreleased` section: released versions
only, so a reader never sees notes that are not in a release. `npm run check` fails if one appears.
The plugins are versioned and released separately: a fragment under
`plugins/hello-retail/changelog.d/` only ever lands in a `hello-retail` release, and the same for
`hello-retail-staff` and `hello-retail-rest-api`, even when one PR touches all three.

Write the entry in the same session as the change, while the reason for it is still in context.
`npm run changelog` prints what the next `hello-retail` release will say,
`npm run changelog:staff` the next `hello-retail-staff` one.

**Structure.** A fragment is nothing but these four `###` headings, in this order, and only the
ones that apply — no `##` heading, no title, no prose outside a bullet:

```markdown
### Added      — a skill, reference file, or capability that did not exist before
### Changed    — different behaviour or output from something that already worked
### Fixed      — it was wrong or broken and now is not
### Removed    — a skill or capability that is gone, and what to use instead
```

**One bullet per user-visible change.** Lead with the skill name in backticks, then what is
different for the person using it. Two sentences at most; add a second only when the reader has
to do something differently.

**Write for whoever installs the plugin** — a customer or a Hello Retail colleague who runs the
skills, not a reviewer reading the diff. So:

- Name the skill, never the file path: `search-qa`, not
  `skills/search-qa/references/pages.md`.
- Say what changes in *behaviour*. "Now checks X" beats "updated the checklist".
- No commit SHAs, PR numbers, issue links, or internal process. The compare link is appended
  automatically.
- No customer-identifiable data — the same rule as everywhere else in the repo. Placeholders
  only (`store-IT`, `example-shop.com`).
- Skip pure refactors, typo fixes and lint changes. If nothing is different for the user,
  add nothing; an empty section releases as "Maintenance release — no user-visible changes."

Good:

```markdown
### Fixed

- `search-qa` no longer reports a false FAIL on price parity for shops that lazy-load prices.
- `feed-setup` handles feeds whose variants share one parent SKU; these previously collapsed
  into a single product.

### Changed

- `recom-developer` writes new designs as REVIEW drafts instead of leaving them unassigned,
  so they show up in the dashboard's draft list.
```

Bad — reviewer-facing, path-shaped, or no behaviour stated:

```markdown
- Updated search-qa SKILL.md and references (#42)
- Refactored the price-parity section for clarity
- Fixed bug in feed-setup
- Added handling for store-actualcustomer.com
```

**Never write a `##` heading or a date by hand**, and never edit `CHANGELOG.md` — the workflow
owns the whole file. Your PR only ever adds one file under `changelog.d/`.

## Current state

The repository is public. Merging to `main` publishes: the Release workflow bumps the version,
rolls the changelog, tags and cuts a GitHub Release carrying that version's notes.

`hello-retail` is being prepared for Anthropic's plugin directory: its `.mcp.json` holds only the
`hello-retail` HTTP server, it ships no hooks, it installs nothing, and its browser is Claude in
Chrome. `hello-retail-staff` keeps the Playwright servers, the `browser-login` skill that sets
them up, and the hooks. A rule a hook enforces is therefore always written in the skill text as
well — in `hello-retail` the text is the only guard — and shared text never promises that a hook
will block something: it says "where the plugin ships hooks". A skill both plugins carry therefore words every browser step for both backends: the
Playwright tool "where the plugin ships it", and the Claude in Chrome route — never a setup or
install instruction (`knowledge/docs/browser-login.md` is the one place that says which browser
a plugin has). The eight Playwright code files under `skills/*/scripts/*.js` still have only a
by-hand route on Claude in Chrome.
