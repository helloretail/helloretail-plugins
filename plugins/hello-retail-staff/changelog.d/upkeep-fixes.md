### Changed

- `search-developer` and `qa-checklists` no longer save what they learned in the installed plugin, where the next
  update overwrites it. After your yes, the learning goes to the plugin team, or into the repository when you work there.
- `customer-analytics-report` shows the real period in its texts instead of always "the last 30 days", and no longer
  claims that search converts efficiently whatever the numbers say.

### Fixed

- `customer-handoff` asks for a website UUID or company ID when you give only a domain, because no tool can look up
  a website by its domain.
