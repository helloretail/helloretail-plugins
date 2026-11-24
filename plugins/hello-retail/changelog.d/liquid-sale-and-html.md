### Fixed

- `tile-extractor`, `triggered-email-developer` and `newsletter-qa` compute the discount percentage inside `{% if product.isOnSale %}` without an extra `oldPrice > 0` guard. `isOnSale` already means the price is below the old price.
- `tile-extractor` keeps the trailing `| escape` on stripped description fields and explains why: `strip_html` has been seen to leave tags in place in recommendation designs. It also points to the feed transform as the lasting fix.
