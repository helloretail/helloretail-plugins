### Added

- `search-developer` and the wiki now explain that `searcher.return_filters` always reads back as undefined, so a guard on it never changes, and that every imported module in the init code downloads before the code runs, so an early `return` saves no downloads.
