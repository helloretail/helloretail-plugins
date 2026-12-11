### Changed

- `feed-setup` now strips BBCode, HTML and entities from `description`, matching known tag names only so real bracketed text survives. On WooCommerce it falls back to the excerpt (`shortDescription`) when the long description is empty.
- `feed-setup` now re-reads the feed with `feeds_get` right before every `feeds_update`, so an edit someone made in the dashboard meanwhile is merged instead of overwritten.

### Fixed

- `feed-setup` no longer writes loose `!= 0` tests, which pinned flags such as `inStock` true on products that lack the field.
