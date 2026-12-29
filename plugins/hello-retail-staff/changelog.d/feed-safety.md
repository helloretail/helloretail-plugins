### Fixed

- `feed-setup` now creates feeds with both pagination safety stops off. Left on, a short first
  page could end the run early and mark the rest of the catalogue as deleted.
- `feed-setup` asks for a yes to the diff before it changes an existing feed.
- `feed-setup` warns that running an inactive feed still writes to the live catalogue, and never
  starts a run without a yes.
- `feed-migration` no longer rounds prices to whole numbers unless the old feed did.
- `feed-migration` asks for a yes to the diff before it updates a feed in place, and warns
  against running the new feed as a test.
