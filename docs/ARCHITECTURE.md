# Architecture

StockWise is designed as one Laravel application with a React and Inertia interface and one PostgreSQL database. Separate business modules share the same release so stock, orders, and audit records can be updated together. The repository currently runs the Laravel React starter kit. [Roadmap](ROADMAP.md)

```mermaid
flowchart LR
    U[Warehouse and office staff] --> W[React and Inertia web app]
    W --> A[Laravel business modules]
    A --> P[(PostgreSQL)]
    A --> Q[Queue worker and scheduler]
    Q --> P
```

## What each part owns

| Area                        | Responsibility                                                                                  |
| --------------------------- | ----------------------------------------------------------------------------------------------- |
| Identity and Audit          | Approve accounts, grant access, and record who changed business or security data.               |
| Catalog and Warehouse       | Define products, warehouses, and storage locations.                                             |
| Inventory                   | Own balances, reservations, movements, and transfers.                                           |
| Procurement and Fulfillment | Own purchase and outbound orders. Call Inventory to post receipts and shipments.                |
| Analytics and Intelligence  | Report on committed data. Later, use operating history to forecast demand and suggest reorders. |

When staff receive a purchase order, Procurement records what arrived and Inventory updates the location balance. The receipt, balance, movement, and required audit record commit together. Secondary work such as notifications starts after the commit. [Module dependency diagram](../.ai/reference/diagrams/module-dependencies.md)

## Where code belongs

| Location                                                                    | Responsibility                                                                                                                                               |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `app/Modules/<Module>/`                                                     | Business actions, models, policies, HTTP controllers and requests, events, listeners, and jobs with a clear domain owner. Use the existing `App\` namespace. |
| `app/Models/User.php`, `app/Actions/Fortify/`, `app/Providers/`             | Existing user model, Fortify integration, and framework bootstrapping. Keep existing settings wiring unless its behavior must change for managed accounts.   |
| `app/Http/Middleware/`, `bootstrap/`, `config/`                             | HTTP middleware, application setup, and runtime configuration                                                                                                |
| `routes/`, `database/`, `tests/`                                            | Named route files loaded from the standard Laravel entry points, ordered migrations, factories, seeders, and independently runnable module tests             |
| `resources/js/pages/`, `resources/js/features/`, `resources/js/components/` | Inertia entry pages, reusable feature code as it appears, and shared UI primitives. Preserve starter layouts, hooks, and aliases.                            |

Add conventional subdirectories as each module needs them. Laravel’s existing PSR-4 mapping loads module classes. Explicitly map policies and factories for namespaced models. Register listeners through existing Laravel bootstrap or service providers. Introduce a module provider when a module needs bindings or boot logic. Put broadly reusable code in `app/Shared/` only after it has concrete consumers and a clear responsibility.

For example, a Catalog use case can live in `app/Modules/Catalog/Actions`, its Inertia page in `resources/js/pages/catalog`, and its request-level tests in `tests/Feature/Catalog`. Register the route under the existing Laravel web entry point and consume the route through Wayfinder. Add these directories with the first real Catalog use case.

## Boundaries and data flow

1. A named web route reaches a controller after authentication and applicable middleware. The controller or Form Request applies resource authorization and validates input. Use the same capability and domain preconditions for alternate entry points.
2. A module action runs the use case and delegates cross-module writes to the owner’s public action. Focused services handle genuinely shared logic within a module. Models represent persisted state, relationships, casts, and appropriate local behavior.
3. The coordinating action owns the transaction for workflows spanning modules. Procurement locks its purchase document before invoking Inventory for a receipt. Fulfillment follows the same pattern for reservations and dispatch. Inventory owns stock validation, locking, and posting.
4. Record required audit entries in the originating transaction. Dispatch secondary events after commit. Use stable event and operation identifiers so listeners can retry safely.
5. The controller returns an Inertia page, redirect, or authorized export. Treat frontend capability flags as presentation data and enforce access on the server.

A module uses public queries for ordinary reads from another owner. Analytics may use documented read-only joins for report paths, with query ownership and test coverage in Analytics. A module owns writes to every table it manages. Inventory does not read or write Procurement and Fulfillment internals. Accept explicitly typed origin and line identifiers through Inventory’s interfaces.

Catalog and Warehouse each own the decision to archive their records. The application provider supplies their archive checks using public Inventory, Procurement, and Fulfillment queries for live stock and open work. The owning archive action runs those read-only checks while holding an exclusive row lock on the master record. Order creation and stock posting take shared row locks that conflict with archival before validating the same records. The application provider wires the checks so Catalog and Warehouse can keep their module imports acyclic.

Identity supplies the user and authorization context to module entry points. Audit owns its write action and data lifecycle and accepts actor and subject identifiers without using the source module’s models. Keep circular imports out of both interfaces.

Use Laravel events and database-backed jobs for notifications and other secondary work. A post-commit publication can be interrupted after the database commits. Core state, posted stock, audit trails, and the initial dashboard depend on committed tables. Scheduled Intelligence calculations can rebuild from the same data. Reassess delivery guarantees if a future integration requires durable publication. [Laravel events](https://laravel.com/docs/13.x/events#dispatching-events-after-database-transactions), [Module communication decision](../.ai/reference/adr/0003-module-communication.md)

## Deployment and growth

Start with one application host, a TLS reverse proxy, and managed PostgreSQL. Run the web process, worker, and scheduler separately so they can be supervised. See [Deployment](DEPLOYMENT.md) for the release and recovery workflow.

The organization-wide authorization model keeps the first release straightforward. Warehouse-scoped grants would touch policies, list filters, job execution, and export access. Multi-tenancy would require tenant identity, isolation throughout the schema and query paths, a migration of existing data and constraints, and isolation tests for sessions, jobs, cache, audit, and reports. Revisit the decision when tenant-specific requirements are known.

## Design decisions

| Decision                                                                             | Why it matters                                                                                                |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| [Modular monolith](../.ai/reference/adr/0001-modular-monolith.md)                    | One release is simpler to operate, and modules have clear ownership.                                          |
| [PostgreSQL and a stock ledger](../.ai/reference/adr/0002-database-strategy.md)      | Current balances answer availability quickly. Movement history shows how those balances were reached.         |
| [In-process module calls](../.ai/reference/adr/0003-module-communication.md)         | Related stock, order, and audit changes can succeed or fail together.                                         |
| [Fortify and role-based access](../.ai/reference/adr/0004-authorization-strategy.md) | Staff use the existing authentication stack, while administrators can customize roles within their authority. |
