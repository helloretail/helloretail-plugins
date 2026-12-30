### Added

- `pages-qa` now also checks the code and settings of a Pages setup: click tracking, texts left in
  English, the price filter's currency, filters on fields that are not indexed, out-of-stock and boosts.
- `search-qa` and `recom-qa` read boosts, search priority, personalization, algorithms and recommendation
  load order themselves. These used to end up on your manual list.

### Changed

- `search-developer`: a small change to an existing Search design is sent as only the changed part,
  not as the whole field again.
- `search-developer` tells you whether the customer can see the new Search draft. A draft made with a
  supervisor login is hidden from them until it is moved to review.
- The check that stops CSS in a markup field also covers these partial Search changes.

### Fixed

- `search-qa` and `recom-qa` look for the category personalization setting under its real name.
- `search-qa` no longer takes a Search config with a pending draft for one that was never published.
- `support-debugging`: the list of what the Hello Retail tools can do is up to date. Running a feed,
  search redirects, page URL overrides, pinned products, tracked orders, banner sizes and image
  uploads are no longer missing or listed as impossible.
- `support-debugging` finds the full change history of a recommendation box or page, not only one entry.
