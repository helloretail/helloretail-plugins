### Added

- `api-qa` checks an API-based Search, Recommendations or Pages integration before handoff: it
  switches on the API log (only after you say yes), does each action on the site and checks the
  request in the log, then reads real traffic, analytics and feeds and switches the log off.

### Changed

- `search-qa`, `recom-qa`, `pages-qa` and `qa-checklists` ask whether to run `api-qa` when
  they skip a feature as API-based; on "Not now" the API check goes on the operator's manual list.
