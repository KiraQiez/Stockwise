# Inventory

Inventory owns stock availability, posting, traceability, thresholds, and reconciliation. It is the only module that changes balances, reservations, or the ledger. Procurement and Fulfillment own their documents and call Inventory inside the coordinating transaction. See the [posting protocol](../DATABASE.md#posting-protocol).

| Area                       | Contract                                                                                                                                                                                                                                                              |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Data                       | `stock_levels`, `stock_operations`, `stock_movements`, `stock_reservations`, `stock_transfers`, `stock_transfer_items`, `stock_thresholds`, `stock_capacities`                                                                                                        |
| Public actions and queries | Receive, dispatch, adjust, reserve, release, dispatch and receive transfers, resolve transfer exceptions, reconcile, manage thresholds, and read availability or movement history                                                                                     |
| Inputs and outputs         | Typed actor, origin, product and location quantities, and a stable operation key. Return a committed operation reference and the posting outcome.                                                                                                                     |
| Dependencies               | Catalog and Warehouse lookup and eligibility interfaces, authorization at entry points, and Audit writer                                                                                                                                                              |
| Permissions                | `inventory.view`, `inventory.receive`, `inventory.dispatch`, `inventory.adjust`, `inventory.transfer`, `inventory.transfer_receive`, `inventory.reconcile`, `inventory.manage_thresholds`. Order workflows use the relevant Procurement or Fulfillment authorization. |
| Events                     | Publish `StockChanged` after commit with the operation and affected stock identifiers. Consumers must handle repeats.                                                                                                                                                 |

## Stock operations

| Operation               | Effect                                                                                                                                                                                                                                             |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Receive                 | Add positive quantity to a physical location. Stand-alone receipts carry a separate origin and reason from purchase receipts.                                                                                                                      |
| Dispatch                | Deduct from available stock, or deduct from the reserved balance for a shipment using its own reservation.                                                                                                                                         |
| Reserve or release      | Change reserved quantity and record the reserved delta in history. On-hand stays the same.                                                                                                                                                         |
| Transfer dispatch       | Move unreserved stock from the source to its system transit location in a single posting.                                                                                                                                                          |
| Transfer receipt        | Move the confirmed quantity from transit to the destination. Lock the transfer and validate its per-line outstanding quantity even when multiple transfers share a transit location.                                                               |
| Transfer return or loss | Return remaining stock to its physical source or write off the confirmed loss from transit. Require `inventory.transfer` for either resolution and `inventory.adjust` for a write-off. Record the reason and link the transaction to the transfer. |
| Count or correction     | Compare the observed revision and reconcile using a reasoned adjustment. Use a linked compensating entry to correct a posted movement.                                                                                                             |

Available equals on-hand less reserved at a physical location. Transit is tracked separately and the destination sees availability only after receipt. Reject quantities above availability or outstanding amounts, invalid locations, negative balances, and adjustments that invalidate reservations. Cancel draft transfers directly. Resolve dispatched quantities via receipt, return, or loss and close only when all dispatched quantities are accounted for.

Transfer drafts record the signed-in requester, chosen business date, reason, source and destination, and one or more products in their base units. The draft date describes the request. Dispatch and receipt keep their own posting dates.

Post Stock records a stock date, defaulted from the business time zone configured by `APP_BUSINESS_TIMEZONE`. The date can be today or earlier and is used to order and filter movement history. Balances update when the operation posts, and the original posting timestamp remains available for audit.

Balances opens on the warehouse overview. Warehouse capacity is the arithmetic mean of each configured product’s on-hand quantity divided by its warehouse maximum. Each product contributes one percentage in its own base unit. Include reserved stock and sum across active physical locations. Exclude stock in transit and products without a maximum. Display percentages above 100% while capping the progress bar fill at 100%. Maximums guide stock planning and do not block posting.

Open View on a warehouse to see one row per product with the current stock, maximum, fill percentage, and expandable location balances. Open Edit to set or clear maximums for active products in that warehouse, including products without stock. The warehouse editor uses the inventory threshold management permission. You can also set a positive maximum per product and warehouse during product registration or editing. Authorized staff can also update it alongside a physical count. The count and maximum update commit together, and a stale count changes neither.

For reconciliation, compare on-hand to the sum of physical movement deltas, reserved to both reserved movement deltas and open reservations, and transit to transfer quantities outstanding. Review discrepancies with their operation and source references before posting a correction.

## Acceptance tests

Cover duplicate and conflicting keys, insufficient and reserved stock, competing dispatches, concurrent creation of the same balance row, successful and failed paired postings, partial receipt, transit return and loss, stale physical counts, and successful ledger reconciliation. Assert balance, movement, document, and audit results together on failures and retries.
