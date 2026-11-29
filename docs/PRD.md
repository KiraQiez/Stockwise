# Product requirements

## Context and objectives

StockWise gives one organization a dependable view of stock across multiple warehouses. Warehouse staff should be able to post physical operations, purchasing should see what suppliers still owe, and analysts should be able to trace reported inventory back to the transactions that produced it.

Administrators approve staff and manage roles. Warehouse managers oversee stock and resolve discrepancies. Warehouse staff post receipts, transfers, and dispatches. Procurement officers track suppliers and orders. Analysts review inventory and performance.

## First showcase release

- Sign in with one of the seven seeded demo accounts. Showcase custom roles, grouped capabilities, account status changes, and audit history.
- Maintain products, categories, stock-keeping units, units of measure, reference costs, warehouses, and storage locations.
- Receive, dispatch, adjust, and transfer stock. Show on-hand, reserved, available, and in-transit quantities. Reconcile balances against immutable movement history.
- Manage suppliers, approved purchase orders, partial receipts, outbound orders, reservations, and shipments.
- Provide warehouse dashboards, stock levels and movements, low-stock, slow-moving and dead-stock reports, an estimated current valuation, and CSV exports.

Warehouse access applies organization-wide after the user passes capability checks. The release uses one business currency and one base unit per SKU. Stock transfers become available at the destination as receipts are confirmed. Valuation uses the current catalog reference cost and labels the result as an estimate.

Future work includes demand forecasts, reorder recommendations, and anomaly detection after a usable history exists. Multi-tenancy, accounting-grade valuation, lot and serial tracking, expiration, carrier and accounting integrations, and automatic purchasing are outside the first release.

## Functional requirements and acceptance criteria

| ID     | Requirement                       | Observable acceptance                                                                                                                                                                                                                                                                                                                       |
| ------ | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-001 | Manage demo access                | A visitor selects a demo account and signs in with its seeded credentials. Public registration shows a disabled message and the Users page shows a disabled Create user button. An authorized administrator can assign roles and manage account status. The next server request enforces a revoked permission, even in an existing session. |
| FR-002 | Maintain products and locations   | An authorized user creates an active product, warehouse, and location. Duplicate SKUs and warehouse-local location codes are rejected.                                                                                                                                                                                                      |
| FR-003 | Receive purchase orders in parts  | For an approved order of 30 units, a receipt of 12 increments stock by 12 and leaves 18 open. Retrying the same receipt preserves the balance. Posting the final 18 completes the order.                                                                                                                                                    |
| FR-004 | Transfer stock between locations  | Dispatching 10 units reduces source availability by 10. Destination availability stays unchanged until receipt. Receiving 8 increases destination availability by 8 and leaves 2 in transit with a visible way to resolve them.                                                                                                             |
| FR-005 | Allocate and ship outbound orders | Allocate 7 units, ship 4, then cancel the remaining 3. On-hand stock falls by 4 and the remaining reservation is released. Every change is traceable to the order.                                                                                                                                                                          |
| FR-006 | Report and reconcile stock        | An authorized analyst filters inventory by warehouse and exports matching results. An authorized manager traces an unexpected balance to its stock operation and posts a reasoned correction.                                                                                                                                               |

## Release checks

- Verify that concurrent and repeated requests preserve stock accuracy, that staff can act only within their permissions, and that important changes are traceable.
- Test with the pilot workload and verify that the main workflows work on narrow screens and with a keyboard.
- Confirm monitoring and demonstrate backup recovery within the agreed targets. [Deployment and recovery](DEPLOYMENT.md)
