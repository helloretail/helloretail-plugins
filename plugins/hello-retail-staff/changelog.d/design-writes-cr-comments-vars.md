### Changed

- `search-developer`, `pages-developer` and `recom-developer` no longer add explanatory comments to a design, since every stored character ships to the storefront; they explain the change in the diff instead. Before a write they check for carriage returns, which the write strips, and warn you that the dashboard diff will then show every line changed.
- `triggered-email-developer` no longer adds explanatory comments either, since the HTML ships to every recipient. `newsletter-developer` keeps short comments where they help: its code only feeds the image renderer.
- `search-developer` and `pages-developer` keep digits out of new design input names (`text_stock_sold_out`, not `text_stock_1`), because a digit in the name breaks the template.
- The wiki's foundation rules now say the same: no explanatory comments in design fields, and no digits in input names.
