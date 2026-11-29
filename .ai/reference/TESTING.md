# Testing

StockWise uses Pest with Laravel’s test harness, Inertia assertions, Vite+ and TypeScript. Database-backed development and CI tests use disposable PostgreSQL 18 databases. Use factories for persistent test data and run module tests independently. [Test database setup](../../docs/DEVELOPMENT.md#test-database)

| Layer                  | What it proves                                                                                                                   |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Unit                   | Pure permission-related calculations, business rules without persistence, quantity arithmetic, and forecast calculations         |
| Feature                | HTTP authorization and validation, Fortify and lifecycle flows, redirects, Inertia props, and export access                      |
| Module integration     | Database constraints, cross-module postings, audit records, rollback, idempotency, after-commit behavior, and report consistency |
| Concurrent integration | Outcomes under real contention using independent database sessions and committed fixtures                                        |
| Frontend               | Existing JS runner for client logic with observable value, Inertia contract assertions, and focused browser acceptance workflows |

## Critical scenarios

| Area                        | Required cases                                                                                                                                                                                                                                                                           |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Identity and Audit          | Guest, pending, inactive and unauthorized access, custom-role creation, assignment and revocation with an existing session, delegated administrator escalation attempts, protected user changes, concurrent attempts to remove the last eligible Super Admin, committed audit on success |
| Inventory                   | Receive and dispatch, insufficient or reserved stock, item balance creation under concurrent receipts, two competing dispatches, duplicate and conflicting retries, rollback on injected failure, ledger and reservation reconciliation                                                  |
| Transfers                   | Source depletion and transit balance, partial receipt, excess receipt rejection, remaining transit after partial receipt, return or loss compensation                                                                                                                                    |
| Procurement and Fulfillment | Approved partial receipt, rejection of over-receipts and over-shipments, rollback of document and stock together, allocation, partial shipment, and release of unshipped reservations on cancellation                                                                                    |
| Reporting and Intelligence  | Filter and export authorization, warehouse totals against known transactions, transit counted once, reference-cost totals, reproducible forecasts and sparse-history behavior                                                                                                            |

Use committed fixtures and separate connections for lock tests. Coordinate the competing requests or transactions and verify both outcomes plus persisted balance, ledger, and document counts. Use a database test path that allows a real commit for after-commit behavior. Avoid testing framework internals or relying on timing sleeps for contention tests.

## Browser acceptance

Exercise demo sign-in, disabled signup, account approval, role and permission editing, a purchase receipt, a transfer receipt, and a shipment through the starter-backed interface. Check keyboard navigation and form errors, narrow layouts, disabled and loading states, duplicate submission, and recovery after a domain conflict. Exercise permission revocation with a signed-in browser and verify the backend also rejects a direct unauthorized request.

## Quality gate

GitHub Actions installs Composer and npm dependencies from lockfiles and starts a PostgreSQL 18 service for the job. Build assets before running the quality gate so the Wayfinder plugin generates the typed routes on a clean checkout. Run the same commands locally once the test database is configured.

```bash
npm run build
composer ci:check
```

Generate Wayfinder types before checking TypeScript when a clean checkout needs them. If a change touches PHP files, use `vendor/bin/pint --dirty --format agent` for formatting before review. Run the smallest applicable test set while iterating. See [Development](../../docs/DEVELOPMENT.md) and [Production readiness](../../docs/ROADMAP.md#phase-8-production-readiness).
