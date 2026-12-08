# knowledge/

The source the two managed plugins are built from. `hello-retail` (customers and their
developers) and `hello-retail-staff` (Hello Retail's own team) are built from the same skills,
wiki and shared docs; `hello-retail` leaves out the skills only staff can run and the hooks. An installed plugin gets only its own folder, so they cannot share files
at run time; what they share is written once here and copied into each plugin.

| Here | Becomes, in each plugin | What it is |
|---|---|---|
| `wiki/` | `docs/wiki/` | The knowledge base — the source of truth |
| `docs/` | `docs/` | Behaviour the skills share: browser login, design writes, hand-off, asking the operator |
| `skills/` | `skills/` | One folder per skill: `SKILL.md`, `references/`, `scripts/` |
| `hooks/` | `hooks/` — in `hello-retail-staff` only | `hooks.json` and the scripts it runs. `hello-retail` ships no hooks: the plugin directory refuses command hooks, so there the rule in the skill text is the only guard |
| `AUTHORING.md` | not copied | The skill playbook |
| `plugins.json` | not copied | Which plugins are built, the skills each one leaves out, and whether it carries `hooks/` |

## Changing something

1. Edit the file here. Never edit `skills/`, `docs/` or `hooks/` under `plugins/hello-retail*/`.
2. `npm run sync` — writes the copies.
3. Commit the source and the copies together, with a release note in each plugin's
   `changelog.d/` when the change is visible to whoever installs it.

`npm run check` fails when a copy differs from what the sync writes.

## Rules

- **One text for both plugins.** Do not write a customer or a staff variant of a skill. What
  differs between the plugins lives in the files edited in place under `plugins/<plugin>/`:
  `plugin.json`, `.mcp.json`, `README.md`.
- **A staff-only skill is left out of `hello-retail`, not rewritten.** A skill that needs
  `internal_*` MCP tools or Hello Retail's own systems goes under `hello-retail` →
  `excludeSkills` in `plugins.json`. A skill both plugins carry never points at it by path and
  names it only as optional ("where the plugin has it"); `docs/hand-off.md` → *The record* is
  the pattern. `npm run validate` fails on a path into a skill the plugin does not carry.
- **Every browser step is written for both backends.** `hello-retail` runs on Claude in Chrome
  and ships no Playwright server; `hello-retail-staff` has both. Name the Playwright tool as
  "where the plugin ships it", give the Claude in Chrome route next to it, and never write a
  setup or install instruction outside the `browser-login` skill. `docs/browser-login.md` is the
  one place that says which browser a plugin has.
- **Write the plugin's name as `hello-retail`**: `mcp__plugin_hello-retail_playwright__…`,
  `hello-retail:plugin-feedback`. The sync puts each plugin's own name in its copy.
- **Paths are written as the installed plugin sees them**: `${CLAUDE_PLUGIN_ROOT}/docs/wiki/…`
  into the wiki, `../<skill>/…` from a `SKILL.md` to another skill.
- **No customer-identifiable data** — names, domains, UUIDs, screenshots. Placeholders only.
