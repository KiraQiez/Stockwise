# Procurement

Procurement owns suppliers, purchase orders, and goods receipts. It tracks what has been approved, received, and left open. Inventory posts accepted stock. Supplier payments, invoice matching, and purchasing integrations are outside the MVP.

| Area                | Contract                                                                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Data                | `suppliers`, `purchase_orders`, `purchase_order_items`, `goods_receipts`, `goods_receipt_items`                                                              |
| Actions and queries | Manage suppliers, create and edit draft orders, approve orders, post goods receipts, cancel unreceived quantities, and query open orders and receipt history |
| Dependencies        | Catalog product lookup, Warehouse location eligibility, Inventory receiving, and Audit writer                                                                |
| Permissions         | `procurement.view`, `procurement.manage_suppliers`, `procurement.create`, `procurement.approve`, `procurement.receive`, `procurement.cancel`                 |
| Events              | Publish completion events for approval, receipt, or cancellation where a consumer needs them. Inventory publishes its own stock event.                       |

## Workflows and edge cases

- Build a draft against an eligible supplier and receiving warehouse. Capture a base-unit quantity and agreed unit cost on each line. Once approved, freeze lines for receiving.
- Receive one or more quantities against approved lines into eligible physical locations in the order's warehouse. Lock the order and check the receipt key before validating the remaining quantity. Link each posted receipt to its Inventory operation. Commit receipt details, stock, order state, and audit together.
- Use draft, approved, partially received, received, and canceled statuses. A partially received order can close its unreceived remainder through cancellation. Retain the quantities that were actually received in history.
- Reject receipts against unapproved or canceled orders, wrong locations, incorrect units, and quantities above the outstanding amount. Handle replay before rejecting a transition on an already completed order. Use linked compensations for posted corrections.

## Acceptance tests

For an order of 30 units, post 12, retry without duplication, then post 18 and verify completion. Test wrong location, over-receipt, competing receipts, missing permission, cancellation after a partial receipt, and failure after an intermediate write.
