### Changed

- `support-debugging` now checks the company's site list against the domain or brand in the
  ticket before picking a site, and asks on a mismatch, because a wrong or disabled company id
  still returns sites marked `PRODUCTION`.
- `support-debugging` explains how to map the numeric search config id in a dashboard URL to the
  config key the MCP uses, through the on-site Hello Retail widget's Search tab.
