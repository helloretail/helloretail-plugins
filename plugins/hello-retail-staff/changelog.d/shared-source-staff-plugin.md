### Added

- `hello-retail-staff` is a new plugin for Hello Retail staff. It carries the same skills,
  knowledge base, hooks and Playwright browser servers as `hello-retail`, built from the same
  source. Install it in place of `hello-retail`, not next to it: with both enabled every skill
  and the `hello-retail` MCP server load twice.
- Skills are called `/hello-retail-staff:<skill>` and the browser tools
  `mcp__plugin_hello-retail-staff_playwright…`. A permission rule or allowlist written for the
  old names needs the new ones.
