### Changed

- `feed-setup` starts Shopify feeds from one maintained template that also reads colour codes from Shopify's
  colour metafield, keeps digits in field names, and skips deleted references instead of failing.

### Fixed

- `feed-setup`: the Shopify template no longer fails on a product without a main image, and no longer removes
  collections named after another product's brand.
