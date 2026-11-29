# Database design

Target PostgreSQL 18 for development, CI, and production. Use one primary database, checked-in Laravel migrations, and conventional Eloquent persistence. Keep application data and roles from each environment isolated. The [entity relationship diagram](diagrams/entity-relationships.md) shows the initial relationships.

## Ownership

| Owner        | Tables                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Identity     | `users`, role and permission tables and pivots, and the account lifecycle fields on users                                                  |
| Catalog      | `categories`, `units_of_measure`, `products`                                                                                               |
| Warehouse    | `warehouses`, `storage_locations`                                                                                                          |
| Inventory    | `stock_levels`, `stock_operations`, `stock_movements`, `stock_reservations`, `stock_transfers`, `stock_transfer_items`, `stock_thresholds` |
| Procurement  | `suppliers`, `purchase_orders`, `purchase_order_items`, `goods_receipts`, `goods_receipt_items`                                            |
| Fulfillment  | `outbound_orders`, `outbound_order_items`, `shipments`, `shipment_items`                                                                   |
| Analytics    | Reads approved operational data for reports. Introduce persistent projections when representative workload justifies them.                 |
| Intelligence | `demand_forecasts`, `inventory_insights`                                                                                                   |
| Audit        | `audit_records`                                                                                                                            |
| Framework    | Password reset tokens, sessions, jobs, failed jobs, queue batches, and cache tables                                                        |

## Keys, precision, and history

- Use conventional internal bigint keys, foreign keys for known parent records, and unique keys for canonical SKUs, normalized email, warehouse codes, location codes per warehouse, and document numbers in their owning modules. Keep historic identifiers reserved after archive.
- Use `numeric(20,6)` for quantity and `numeric(20,4)` for unit costs and prices. Apply the base unit’s allowed scale before storage. Pass decimal strings across PHP and TypeScript boundaries and use exact arithmetic. Round displayed totals according to the configured business currency.
- Store domain timestamps in UTC with time zone-aware columns. Distinguish recorded time from effective time only where the workflow supports it. Convert report windows from the configured organization time zone to UTC.
- Archive master data and deactivate users. Reject archival while stock or open work depends on a record. Monetarily relevant document lines preserve the agreed unit amounts. Posted movements and audit records are append-only during normal operation. Use restricted foreign keys to protect historical references and a runtime database role with only the required read and insert grants on append-only tables.
- Record document references explicitly. Procurement receipts and fulfillment shipments link to their inventory operation, and their lines reference the corresponding order lines. Inventory stores allowlisted origin types and stable source identifiers supplied by callers, including an order-line reference for reservations. Resolve ownership and consistency on the write path, and retain traceability across voids and corrections.

## Posting protocol

Each balance row represents a product and storage location. It holds on-hand, reserved, and a revision for detecting stale reconciliation counts. Available equals on-hand less reserved for operational locations. The system transit location per source warehouse is excluded from available stock. Product and warehouse thresholds are separate. Ledger rows record signed changes in on-hand and reserved quantities with an operation identifier, actor, reason where applicable, and links to original entries for compensation.

1. Check the actor’s current authority and validate the input shape. Open the coordinating transaction and lock the originating order or transfer and affected lines where applicable. Use the unique operation key to check for a replay before validating a new state transition. An identical replay yields its prior result after authorization. A conflicting payload returns a conflict without posting. Claim the key for a new posting before writing its effects.
2. Lock affected master records in a consistent order so their status cannot change during posting. An archive action locks the record before checking current references. Create missing zero-balance rows with a conflict-safe insert and lock affected balance rows in stable product and location order.
3. Recheck availability, document quantities, eligibility, reservation ownership, and any observed revision. Write signed ledger entries and change balances and document state in the same transaction. Store the required audit record before committing.
4. Retry eligible deadlocks at the outer transaction boundary with bounded attempts. On failure, roll back the claim, ledger, balances, document state, and audit together. Publish secondary effects after commit.

The database enforces unique stock levels and thresholds, operation-key uniqueness, nonnegative balances, `reserved <= on_hand`, and positive document quantities. The owning action enforces rules that span rows, including remaining quantities, paired transfer entries, and consistent reservation state. See the [Inventory workflows](modules/INVENTORY.md) for posting examples. [PostgreSQL row locks](https://www.postgresql.org/docs/18/explicit-locking.html), [PostgreSQL constraints](https://www.postgresql.org/docs/18/ddl-constraints.html)

## Indexes and migration safety

- Start with inventory history by product, location, and posting time, audit by actor or subject and occurrence time, and orders by warehouse, status, and business date. Index foreign keys used in joins and parent checks where they are not already covered. Add report indexes after evaluating representative query plans.
- Keep migrations in `database/migrations`, ordered by dependencies. Confirm table structure through Boost before proposing changes to existing tables.
- Use a migration principal distinct from the runtime role. Stage incompatible changes with additive schema, backfill, application cutover, and later cleanup. Test upgrades and rollback of the application image against representative schema state. See [Deployment](../../docs/DEPLOYMENT.md).
