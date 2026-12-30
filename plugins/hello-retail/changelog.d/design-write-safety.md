### Fixed

- `search-developer` reads every saved design back and compares it with what it sent, as
  `recom-developer` and `pages-developer` already did.
- `recom-developer` and `pages-developer` check whether a design is used on more than one website
  of the company, and tell you before they build and again when they ask to push.
