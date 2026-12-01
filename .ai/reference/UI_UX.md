# UI and UX

Follow the [StockWise design guide](../../DESIGN.md) for the application shell, visual tokens, and reusable components. Use Tailwind 4 and the existing Radix-based primitives. Keep the same labels for stock quantities throughout the app. A user should be able to tell which warehouse and location they are viewing and whether a quantity is available, reserved, on hand, or in transit.

## Navigation and screens

- Organize authorized navigation around Catalog, Inventory, Procurement, Fulfillment, Reports, and Administration. Catalog groups Products and Warehouses. Open Categories and Units from Products, and set warehouse maximums from Inventory Balances. Inventory navigation shows Balances and Ledger. Use the same compact filters and table styling as Access & Permission. Show Intelligence when it ships and the user has access. Use named Wayfinder routes and Inertia navigation.
- Use **Back** with a left-arrow icon on create and edit screens. Link page-level controls to the relevant list and close inline editors or dialogs in place.
- Keep index screens consistent with search, URL-backed filters, server-side pagination, empty states, and a clear way to reset filters. Keep record details and their history easy to reach from a list.
- Show text with status color, and include explanations for pending, inactive, no-access, and empty results. Give narrow layouts usable filters, controls, and access to table information.

## Forms and transactions

- Use Inertia forms with typed props and generated Wayfinder helpers. Keep server validation messages near their controls, announce outcomes, and move focus to the relevant error or next action.
- Show processing, success, and failure states for requests. Disable a repeated submit while a request is pending and carry the same operation identifier through a retry. Refresh server state after an inventory conflict so the user can decide whether to retry.
- Use a confirmation step for deactivation, cancellations, permission changes with broad impact, and stock actions that need a reason. Show the record, quantities, locations, and consequences before posting. Display progress for partially received or shipped documents.
- Keep posted history readable and provide a distinct action for compensation. Display pending review, transit stock, and report estimates explicitly on the relevant records.

## Accessibility and presentation

Use labeled controls, semantic headings and tables, visible focus, sensible tab order, and dialog focus management. Support keyboard navigation and provide meaningful text for status and chart data. Verify contrast and layouts in both starter themes and at narrow widths. Use date and currency display from the organization settings. See [product journeys](../../docs/PRD.md#functional-requirements-and-acceptance-criteria) and [browser acceptance](TESTING.md#browser-acceptance).
