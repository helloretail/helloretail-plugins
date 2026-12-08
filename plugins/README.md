# plugins/

One directory per plugin. Each directory is a complete, self-contained Claude Code
plugin — Claude Code copies **only that directory** into its cache on install, so a
plugin cannot reach anything at `../`. Bundle everything a skill reads at runtime.

```
plugins/<plugin-name>/
  .claude-plugin/plugin.json   # required: name (== directory), version (semver), description
  skills/<skill-name>/SKILL.md # frontmatter name (== directory) + description + body
  skills/<skill-name>/references/…
  docs/                        # supporting docs the skills read at runtime (optional)
  .mcp.json                    # MCP servers registered on install (optional)
  commands/  agents/  hooks/   # other plugin components (optional)
  README.md                    # what the plugin is for and how to use it
```

Every plugin here must also be listed in [`../.claude-plugin/marketplace.json`](../.claude-plugin/marketplace.json).
`npm run validate` enforces all of the above. The full layout with the reasons behind it, file
templates and the checklist for adding a plugin are in [`../PLUGIN-TEMPLATE.md`](../PLUGIN-TEMPLATE.md).

`hello-retail` and `hello-retail-staff` are built from one source: their `skills/` and `docs/` folders, and
`hello-retail-staff`'s `hooks/` folder, are copies of [`../knowledge/`](../knowledge/), written by `npm run sync` and
never edited by hand. A plugin still cannot reach `../` at run time — which is exactly why the
shared files are copied into each one.

Plugins here:

| Plugin | What it holds |
|---|---|
| [`hello-retail/`](./hello-retail/) | **Managed.** The skills that build and QA Hello Retail designs and feeds, the knowledge skill, the wiki they read (`docs/wiki/`), the `hello-retail` MCP server, and the dashboard-guard hook. No local server: the browser is Claude in Chrome. For customers and their developers. |
| [`hello-retail-staff/`](./hello-retail-staff/) | **Managed, for Hello Retail staff.** Everything in `hello-retail`, from the same source, plus the skills only staff can run: the customer hand-off document, support-ticket debugging, V1 and legacy Shopify feed migration, the customer analytics report, and the Playwright browser servers with their setup skill. Installed in place of `hello-retail`, never next to it. |
| [`hello-retail-rest-api/`](./hello-retail-rest-api/) | **Unmanaged.** The skills that document Hello Retail's public REST APIs — Search, Recommendations, Pages and the four tracking endpoints — so a customer's own frontend calls them correctly. Builds no design and writes no configuration. |
