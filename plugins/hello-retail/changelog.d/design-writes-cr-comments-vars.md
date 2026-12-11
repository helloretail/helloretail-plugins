### Changed

- `search-developer`, `pages-developer` and `recom-developer` no longer add explanatory comments to a design, since every stored character ships to the storefront. Before a write they check for carriage returns, which the write strips, and warn you that the dashboard diff will then show every line changed.
- `search-developer` and `pages-developer` keep digits out of new design input names (`text_stock_sold_out`, not `text_stock_1`), because a digit in the name breaks the template.
