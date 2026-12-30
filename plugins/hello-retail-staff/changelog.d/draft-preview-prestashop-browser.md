### Fixed

- `search-qa` previews a draft on top of a live Search design through its Review row in the on-site widget.
  The hand-built preview is now only for a logged-in browser where that row is missing.
- `feed-setup`: a PrestaShop feed that returns everything on one page is first checked for wrong page
  parameter names, before it is set to a single request.
- `feed-migration` follows the same PrestaShop check before it uses a single request.
- `qa-checklists` uses Playwright whenever it is connected, also when Claude in Chrome is available.
