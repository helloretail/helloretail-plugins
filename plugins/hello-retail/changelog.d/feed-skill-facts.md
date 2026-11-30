### Fixed

- `support-debugging` lists product feeds under the changes that are live on save, not under drafts, and warns that a feed state change through the MCP does not stick, so the operator flips it in the dashboard.
- `feed-setup`, `feed-migration` and `shopify-legacy-to-v2` set `deleteProductsMissingFromFeed` when they create a feed. They no longer claim V2 feeds always delete missing products: a feed carrying only part of the catalogue gets `false`.
- `feed-migration` no longer puts the metadata pass-through line in every transform. It is added only for custom feeds that declare `helloRetailMetaData`.
- `feed-setup` and `feed-migration` open PrestaShop transforms with a `visibility === "none"` guard instead of a null check that never fires, and name the hidden products the first run will delete.
- `feed-setup` keeps untracked Shopify products (Bundles, made-to-order) in stock, and explains why a shop's preorder label can disappear.
- `shopify-legacy-to-v2` no longer says `null` clears an extraData value. Only `""` clears it; `null` keeps the stored value.
