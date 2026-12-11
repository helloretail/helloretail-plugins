### Fixed

- `tile-extractor` adds `| escape` to product data in HTML attributes only for Search and Pages tiles, and never in a recommendations tile. Recommendations already escape their output, so the extra filter showed a title with `"` as `&quot;` on screen.

### Added

- The wiki's Liquid cheat sheet now covers attribute escaping per surface, comparing extraData values as strings (`== 'true'`), and re-listing an `extraDataList` field before `contains` outside search results.
