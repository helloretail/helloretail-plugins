### Changed

- `qa-checklists` now says how to try a CSS fix live: append the test `<style>` to the end of the page body, since a tag in `<head>` loses to the stylesheet Hello Retail injects later. It also warns about `!important` rules in the base CSS.
- `recom-qa`, `search-qa` and `pages-qa` can now show a draft in a new browser context (another viewport or device) by seeding the widget's Show state, which lives in sessionStorage and is not carried by a copied login. Safari users get a tip for when drafts do not show.
