### Changed

- Storefront checks in every skill (`tile-extractor`, the developer skills, the QA skills) now
  run in your own Chrome through the Claude in Chrome extension. Install the extension, connect
  it to Claude, and be logged in to my.helloretail.com in that Chrome.
- `search-developer`, `recom-developer`, `pages-developer`, `newsletter-developer`,
  `triggered-email-developer`, `feed-setup` and the QA skills no longer end by writing a
  hand-off document under `output/handoffs/`. The hand-off message or the QA report is the record.
- `qa-checklists` no longer says Claude in Chrome is unavailable on Windows.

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

### Removed

- The Playwright browser servers and the `browser-login` skill that installed Node.js and
  Playwright are no longer in `hello-retail`. The plugin starts no local server and installs
  nothing. Hello Retail staff keep both in `hello-retail-staff`.
- `hello-retail` no longer runs hooks. The block on browser automation against the Hello Retail
  dashboard and the check that keeps `<style>` out of a design's markup are now rules the skills
  follow, not calls the plugin refuses. `hello-retail-staff` keeps the hooks.
- `customer-handoff`, `support-debugging`, `feed-migration`, `shopify-legacy-to-v2` and
  `customer-analytics-report` are no longer in `hello-retail`: they do Hello Retail staff work and
  need tools only staff have. Staff install `hello-retail-staff` in place of this plugin to keep them.
