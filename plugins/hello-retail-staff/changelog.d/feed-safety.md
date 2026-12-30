### Fixed

- `feed-setup` explains when to turn the two page-size checks off. They stay on by default, with
  exceptions for Viskan, Magento 2 and SmartWeb.
- `feed-migration` no longer turns both page-size checks off on every feed; it follows the same
  rule as `feed-setup`.
- `feed-setup` uses the right parameter for request headers (`headers`, not `customHeaders`), with
  an example for each type.
- `feed-setup` fetches Shopify and Wikinggruppen feeds in one request instead of page by page.
- `feed-setup` asks for a yes to the diff before it changes an existing feed.
- `feed-setup` warns that running an inactive feed still writes to the live catalogue, and never
  starts a run without a yes.
- `feed-migration` no longer rounds prices to whole numbers unless the old feed did.
- `feed-migration` asks for a yes to the diff before it overwrites an existing feed, and warns
  against running the new feed as a test.
