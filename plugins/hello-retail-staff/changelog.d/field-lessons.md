### Added

- `recom-qa` finds out why a box is empty, for example because an earlier box on the page already took its products.
- `search-developer` and `pages-developer` can offer sorting by name (A–Z): they use a copy of the title that
  `feed-setup` now adds on every platform.

### Changed

- `search-qa` repeats lost letters at human typing speed before it rates them. A fault that only shows at
  automation speed is rated Low.
- `qa-checklists` lists four things that look like defects but are normal, such as the tracking tooltip on
  product links and lowercase search texts.
- `feed-setup` asks the customer to send values in the right language. It adds translations in the feed only
  as a last resort, and after your yes.
- `feed-setup` says that a feed can only be turned off in the dashboard, also when the tool answers that it worked.
- `feed-migration` tells you that the old feed has to be turned off in the dashboard, and adds no translations of its own.
