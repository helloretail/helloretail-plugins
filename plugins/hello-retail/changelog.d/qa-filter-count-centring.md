### Added

- `qa-checklists` has a filter-count bubble probe: with a filter option ticked, it measures how
  far the number sits from the centre of the bubble, in pixels.

### Changed

- `search-qa` now measures whether the number in the filter-count bubble is centred, after
  ticking a filter option, at every viewport — it used to judge this from a screenshot, before
  any filter was applied. The check is mandatory, and an offset of 2px or more is a FAIL.
- `pages-qa` now runs the same measured, mandatory filter-count bubble check; it had no
  centring check before.
