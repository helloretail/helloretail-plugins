### Fixed

- `tile-extractor`: comparing a normal tile with a sale or sold-out tile now also finds changed
  texts, links and attributes and missing classes, such as "Add to cart" becoming "Sold out" or a
  disabled button. The template is not written until each change is handled.
