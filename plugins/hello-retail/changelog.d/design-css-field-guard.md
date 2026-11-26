### Added

- `pages-qa` reads the design once and reports CSS found in the page template as a FAIL.

### Fixed

- `pages-developer` no longer puts new CSS in a `<style>` block in the page template: every rule
  goes into the design's stylesheet, and the markup is checked for `<style>` before the diff is shown.
- `search-developer` and `recom-developer` follow the same rule, and the plugin now blocks any
  Pages, Search or Recoms design write whose markup field carries a `<style>` element.
