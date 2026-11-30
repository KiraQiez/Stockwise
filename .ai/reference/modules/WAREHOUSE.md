# Warehouse

Warehouse owns warehouse and storage-location definitions and their operational status. Inventory owns stock in those locations. The first release uses a flat set of locations within each warehouse.

| Area                | Contract                                                                                                                            |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Data                | `warehouses`, `storage_locations`                                                                                                   |
| Actions and queries | Create and update warehouses and locations, archive eligible records, look up locations by warehouse, and check posting eligibility |
| Dependencies        | Identity authorization, Audit writer, and archive checks supplied by the application provider                                       |
| Permissions         | `warehouses.view`, `warehouses.manage`                                                                                              |
| Events              | Warehouse and location status changes can publish after commit. Audit configuration and status changes in their transaction.        |

## Workflows and edge cases

- Require a unique warehouse code and a unique location code within its warehouse. An inactive warehouse makes its locations ineligible for new operational work.
- A warehouse can have a manager. New assignments require an active account with the warehouse management capability. Existing assignments are retained for reference if that account becomes inactive or loses access. Assignment does not grant access.
- Model a system transit location per source warehouse. Expose it to inventory history and transit reporting while limiting ordinary receipt and dispatch to physical locations.
- Prevent archival while active stock, transit, or open work depends on the record. Coordinate status changes with concurrent posting and order creation. Preserve inactive records in historical queries.

## Acceptance tests

Cover create and update permissions, duplicate warehouse and location codes, physical versus system location rules, archival constraints, and a race between archival and posting. Verify history still shows the warehouse and location.
