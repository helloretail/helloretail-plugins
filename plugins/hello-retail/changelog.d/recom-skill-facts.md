### Fixed

- `recom-developer` describes placement mode `REPLACE` correctly: it empties the matched element and renders the box inside it, and the element itself stays. It is the right mode for a placement div the box can render into more than once.
- `recom-developer` no longer upgrades one box's Swiper version on its own. Only the first version a page requests is loaded, so it checks the other boxes that can share the page and moves them together, or says why not.
- `recom-developer` lists the boxes a design save drafted on every website of the company, not just the one it worked on, and warns that unpublished sibling drafts ship with the next edit to those boxes.
