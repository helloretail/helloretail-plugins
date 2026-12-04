# knowledge/

The source the two managed plugins are built from. `hello-retail` (customers and their
developers) and `hello-retail-staff` (Hello Retail's own team) carry the same skills, wiki,
shared docs and hooks. An installed plugin gets only its own folder, so they cannot share files
at run time; what they share is written once here and copied into each plugin.

| Here | Becomes, in each plugin | What it is |
|---|---|---|
| `wiki/` | `docs/wiki/` | The knowledge base — the source of truth |
| `docs/` | `docs/` | Behaviour the skills share: browser login, design writes, hand-off, asking the operator |
| `skills/` | `skills/` | One folder per skill: `SKILL.md`, `references/`, `scripts/` |
| `hooks/` | `hooks/` | `hooks.json` and the scripts it runs |
| `AUTHORING.md` | not copied | The skill playbook |
| `plugins.json` | not copied | Which plugins are built, and the skills each one leaves out |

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
- **Write the plugin's name as `hello-retail`**: `mcp__plugin_hello-retail_playwright__…`,
  `hello-retail:plugin-feedback`. The sync puts each plugin's own name in its copy.
- **Paths are written as the installed plugin sees them**: `${CLAUDE_PLUGIN_ROOT}/docs/wiki/…`
  into the wiki, `../<skill>/…` from a `SKILL.md` to another skill.
- **No customer-identifiable data** — names, domains, UUIDs, screenshots. Placeholders only.
