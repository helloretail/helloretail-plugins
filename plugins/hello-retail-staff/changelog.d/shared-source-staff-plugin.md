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
- `search-qa` now shows one row per Search config in the on-site widget when a config has both a
  live version and a draft — the two cannot be shown together — and says in the report which one
  was tested.
- The QA and developer skills on Claude in Chrome put the on-site widget back as they found it
  and close only the tabs they opened, so a draft you were previewing is still shown afterwards.
- `search-developer`, `recom-developer` and `pages-developer` now check the Hello Retail login as
  soon as the browser is open. If the browser is not logged in they stop and wait for you to log
  in, instead of going on and finding no widget or no draft later.
- The QA skills on Claude in Chrome no longer read a logged-out browser as logged in: the login
  is judged by the address the page ends on.
