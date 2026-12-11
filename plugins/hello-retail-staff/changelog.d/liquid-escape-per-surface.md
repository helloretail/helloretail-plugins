### Fixed

- `tile-extractor` adds `| escape` to product data in HTML attributes only for Search and Pages tiles, not to raw product data in a recommendations tile. Recommendation data arrives already escaped, so the extra filter showed a title with `"` as `&quot;` on screen.
- `tile-extractor` keeps `| escape` after `strip_html` on every surface, now for the right reason: `strip_html` decodes entities, so HTML that arrives encoded would otherwise land in the page as real tags.

### Added

- The wiki's Liquid cheat sheet now covers attribute escaping per surface, why `strip_html` must be followed by `| escape`, comparing extraData values as strings (`== 'true'`), and re-listing an `extraDataList` field before `contains` outside search results.
