# Project context

StockWise is an internal warehouse and inventory application for one organization with multiple warehouses. The target is a modular monolith on Laravel 13, PHP 8.5, PostgreSQL 18, React 19, TypeScript, Inertia 3, and Tailwind 4.

- [Product requirements](../docs/PRD.md) cover users, workflows, MVP boundaries, and acceptance.
- [Architecture](../docs/ARCHITECTURE.md) and the [dependency diagram](reference/diagrams/module-dependencies.md) define where business logic belongs and how modules interact.
- [Database design](reference/DATABASE.md) and the [Inventory specification](reference/modules/INVENTORY.md) define posting, locking, ledger, and reconciliation rules.
- [RBAC](reference/RBAC.md) defines organization-wide capabilities, signup approval, and protected administration.
- [Status](STATUS.md) indicates which parts of the design exist in code. The [starter baseline](reference/BASELINE.md) records the verified stack, and [Development](../docs/DEVELOPMENT.md) gives local commands.
