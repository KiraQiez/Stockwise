# Analytics

Analytics owns dashboards, report definitions, and CSV exports. Initial reports query committed PostgreSQL data. Add a stored projection when measured workload justifies it. Accounting reports and forecasting are outside this module.

| Area                | Contract                                                                                                                                                             |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Data                | No owned tables for initial reports. Use documented read paths over Catalog, Warehouse, Inventory, Procurement, and Fulfillment.                                     |
| Actions and queries | Inventory and warehouse dashboards, movement history, open order summaries, low-stock and inactivity reports, estimated current valuation, and authorized CSV export |
| Dependencies        | Read-only operational interfaces and allowlisted report joins, Identity policies, and Audit writer for recorded export activity                                      |
| Permissions         | `analytics.view` for report data and `analytics.export` for exports, in addition to view access                                                                      |
| Events              | Reports read committed state directly. Inventory change events are available for a future measured need for projections.                                             |

## Report behavior

- Filter by warehouse, product, status, and business time window where applicable. Share the report definition and filter rules between screen and export. Use server pagination and explicit date bounds for history.
- Show physical on-hand, reserved, and available separately from transit. Define low stock as available quantity at or below the configured product and warehouse threshold.
- Measure inactivity from operational outbound demand and present the window used. Exclude administrative adjustments and transfer activity from outbound demand measures. Document KPI labels, time zone, windows, and treatment of zero activity.
- Value on-hand using the current catalog reference cost. Count transit once at the organization level and disclose it separately. Label amounts as estimates. Use exact arithmetic and present missing or zero-cost items clearly.
- Enforce export authorization, bound expensive report queries, and neutralize CSV formula cells. Audit sensitive report exports using report and filter identifiers.

## Acceptance tests

Seed known warehouse balances, transit, reservations, receipts, and shipments. Verify report totals and boundaries, authorization for direct URLs, CSV filters and escaping, and reference-cost behavior. Inspect plans and representative exports before increasing query bounds.
