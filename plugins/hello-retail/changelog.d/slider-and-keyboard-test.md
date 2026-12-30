### Fixed

- The base recommendation slider uses the class that Swiper 11 needs (`swiper`), so products no
  longer spill out of the box. `recom-developer` now changes the class and the Swiper version
  together.
- The recommendation template docs have a Swiper 6 fallback for older customers whose other boxes
  still use it, and `recom-developer` checks for that before it adds a box.
- `search-developer`: the keyboard test script (`keyboard-pass.js`) runs again.
