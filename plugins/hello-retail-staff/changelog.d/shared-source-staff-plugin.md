### Added

- `hello-retail-staff` is a new plugin for Hello Retail staff. It carries everything in
  `hello-retail`, built from the same source, with the Playwright browser servers. Install it in
  place of `hello-retail`, not next to it: with both enabled every skill and the `hello-retail`
  MCP server load twice.
- `customer-handoff`, `support-debugging`, `feed-migration`, `shopify-legacy-to-v2`,
  `customer-analytics-report` and `browser-login` are in this plugin only, and so are the
  Playwright browser servers. `hello-retail` no longer carries them.
- Skills are called `/hello-retail-staff:<skill>` and the browser tools
  `mcp__plugin_hello-retail-staff_playwright…`. A permission rule or allowlist written for the
  old names needs the new ones.

### Fixed

- `tile-extractor` on Claude in Chrome no longer captures a tile cut off after 1 000 characters,
  and no longer mistakes an image's `sizes` attribute for a URL.
- `newsletter-qa` on Claude in Chrome opens the rendered test email over a local address; the
  file path it used before does not open there.
