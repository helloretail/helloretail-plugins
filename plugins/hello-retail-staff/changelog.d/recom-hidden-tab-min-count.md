### Added

- `recom-developer` adds `resizeObserver: true` to sliders pinned to Swiper 6.5.6 when the box sits in a tab, accordion, `x-show` panel or closed drawer, so the slides no longer render full width until the window resizes; Swiper 11 already has it on.
- `recom-qa` accepts `resizeObserver` as the hidden-container fix and no longer fails a Swiper 11 box for missing `observer: true`.
- `recom-developer` can hide a box that returns too few products, with a `products.size` check around the design's markup and script; algorithms have no minimum-product setting, and you choose the threshold.
