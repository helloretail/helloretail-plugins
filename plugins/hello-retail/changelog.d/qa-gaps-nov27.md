### Added

- `search-qa` and `recom-qa` now check the product feed at the start of a run and put a `Feed:` line in the report header. When the feed is failing, a price or stock mismatch is reported as a feed problem first, not a design bug.
- `recom-qa` now checks that every LIVE box can render: it has a design, its placement exists on the page (shadow DOM included), and its crawl settings point at the shop under QA.
- `search-qa` now compares how the filters look on mobile and desktop (price filter, checkboxes, buttons, colours), graded by the card and reported as a note when the card says nothing. Layout is not compared.
- `search-qa` and `recom-qa` now test just below and above the shop's own layout breakpoints, besides the standard viewports.

### Changed

- `search-qa` and `recom-qa` now confirm every FAIL before reporting it: the action was on the visible control, the element was looked for in the whole page, and the failure reproduced in a clean browser.
