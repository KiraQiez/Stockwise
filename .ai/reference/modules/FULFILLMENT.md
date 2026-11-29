# Fulfillment

Fulfillment owns outbound orders, allocation intent, shipments, and order status. Inventory owns all stock reservations and dispatch postings. Carrier integration and warehouse routing optimization are outside the MVP.

| Area                | Contract                                                                                                                                                         |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Data                | `outbound_orders`, `outbound_order_items`, `shipments`, `shipment_items`                                                                                         |
| Actions and queries | Create and edit draft orders, confirm demand, allocate and release reservations, dispatch shipments, cancel unshipped quantities, and query progress and history |
| Dependencies        | Catalog product lookup, Warehouse location eligibility, Inventory reservation and dispatch, and Audit writer                                                     |
| Permissions         | `fulfillment.view`, `fulfillment.create`, `fulfillment.allocate`, `fulfillment.dispatch`, `fulfillment.cancel`                                                   |
| Events              | Publish order confirmation, shipment, or cancellation after commit where a consumer needs the event. Inventory publishes stock changes.                          |

## Workflows and edge cases

- Confirm an outbound order for one source warehouse with base-unit quantities. Allocate stock at physical locations in that warehouse through Inventory. Show outstanding, allocated, and shipped quantities per line.
- Post a shipment against the order's own reservations. A partial shipment consumes only the dispatched quantities. In one transaction, update reservations and on-hand via Inventory, write the shipment, advance order state, and record audit. Preserve the operation key and check replay before applying state rules.
- Cancel outstanding work by releasing unshipped reservations in the same transaction as the document update. Preserve existing shipments. Reject over-shipment and reservations from a different order or warehouse.

## Acceptance tests

Confirm, allocate, partially ship, and cancel the remainder. Verify on-hand, reservations, order quantities, and shipment links. Test insufficient stock, over-shipment, repeated submissions, cross-order reservation use, and rollback of stock and document writes together.
