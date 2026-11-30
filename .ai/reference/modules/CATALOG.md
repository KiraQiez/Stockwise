# Catalog

Catalog owns the product reference data used by inventory and orders. It manages product names and descriptions, canonical SKUs, categories, base units, reference costs, prices, and activation. Inventory owns quantities and Procurement owns purchase-order unit amounts. Accounting valuation and unit conversion are outside the first release.

| Area                | Contract                                                                                                                                                         |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Data                | `categories`, `units_of_measure`, `products`                                                                                                                     |
| Actions and queries | Create, edit, and archive products and maintain category and unit records. Find products by ID or SKU and expose eligibility for new stock and order operations. |
| Dependencies        | Identity authorization, Audit writer, and archive checks supplied by the application provider                                                                    |
| Permissions         | `products.view`, `products.create`, `products.update`, `products.archive`. Category and unit maintenance use the corresponding Catalog write capabilities.       |
| Events              | Product activation, archival, and reference cost changes may publish after commit. Write required audit for master data changes.                                 |

## Workflows and edge cases

- Canonicalize SKU input consistently and reject duplicates, including archived SKUs. Search by name and SKU and filter by category and status.
- Validate decimal values and the product's base unit precision. Once a product has stock or transaction history, preserve its SKU identity and base unit. Correct an incompatible unit setup through a new SKU and audited inventory actions.
- Products can have one optional JPG, PNG, or WebP image. The Catalog permission protects image requests. Images are stored privately on the configured product image disk.
- Archived categories and units are read only. Existing products retain their assignments and can still be edited. New assignments require active references.
- Preserve a product's historical references after archive. Require clearance of live stock and open work first. Reference cost changes affect current valuation estimates. Preserve unit amounts captured on existing documents.

## Acceptance tests

Cover create and update permissions, canonical SKU uniqueness, decimal validation, base unit immutability after use, and archival with active dependencies. Verify historical order or movement detail still resolves after archive.
