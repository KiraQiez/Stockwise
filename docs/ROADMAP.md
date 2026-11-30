# Roadmap and implementation checklist

Phase 4 is complete. Procurement and Fulfillment are next. The showcase uses seeded demo sign-ins and custom roles. Identity audit records are written in the background. Public registration and user creation are disabled. Account status is active or inactive, and demo sign-in has no verification or MFA step. The original release plan tracks Phases 1–6 and 8. Phase 7 can ship later, once enough operating history exists.

## Milestones

| Phase                                                                  | Tasks         | Status                   | Exit criteria                                                                                                            |
| ---------------------------------------------------------------------- | ------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| [0. Planning](#phase-0-planning)                                       | SW-001–SW-002 | Complete                 | Product scope, architecture, security, and agent guidance are documented.                                                |
| [1. Application foundation](#phase-1-application-foundation)           | SW-101–SW-103 | Complete                 | Clean checkout builds and passes the starter authentication suite on PostgreSQL 18.                                      |
| [2. Identity and audit](#phase-2-identity-and-audit)                   | SW-201–SW-205 | Complete                 | Approval, permissions, revocation, and audit work through the application.                                               |
| [3. Catalog and warehouse](#phase-3-catalog-and-warehouse)             | SW-301–SW-303 | Complete                 | Authorized staff can maintain products, warehouses, and locations. Archive guards are ready for operational integration. |
| [4. Inventory](#phase-4-inventory)                                     | SW-401–SW-405 | Complete                 | Inventory balances reconcile with the ledger, reservations and transit. Verified with concurrent PostgreSQL postings.    |
| [5. Procurement and fulfillment](#phase-5-procurement-and-fulfillment) | SW-501–SW-504 | Planned                  | Partial receipts, shipments, and cancellations preserve stock and order history.                                         |
| [6. Analytics](#phase-6-analytics)                                     | SW-601–SW-603 | Planned                  | Dashboard totals reconcile and authorized CSV exports match their filters.                                               |
| [8. Production readiness](#phase-8-production-readiness)               | SW-801–SW-805 | Planned                  | Staging rehearsal, security review, pilot checks, and restore drill pass.                                                |
| [7. Intelligence](#phase-7-intelligence)                               | SW-701–SW-703 | After sufficient history | Forecasts and recommendations are reproducible, explainable, and reviewable by staff.                                    |

## Implementation checklist

P0 marks critical integrity, security, or release gates. P1 marks other required work within its phase. Start a task when its dependencies are complete. Check it off after its acceptance criteria and relevant quality checks pass, and record the command or review evidence with the task. Functional requirement IDs come from the PRD. [Product requirements](PRD.md#functional-requirements-and-acceptance-criteria) · [Quality gate](../.ai/reference/TESTING.md#quality-gate)

### Phase 0 Planning

- [x] **SW-001 · Verify the starter and agree on the product scope** · P0
    - **Depends on.** None. **Accepted when.** The installed stack and starter behavior are recorded, and the first release has agreed account approval, warehouse access, transfer, and valuation rules.
    - **Evidence.** Dependency inspection, Laravel Boost application metadata and documentation search, route discovery, and TypeScript checking completed during planning. [Starter baseline](../.ai/reference/BASELINE.md)
- [x] **SW-002 · Document the design and working conventions** · P1
    - **Depends on.** SW-001. **Accepted when.** The product, architecture, security, and engineering documents identify the intended behavior and module boundaries.
    - **Evidence.** The documentation index, module specifications, diagrams, decision records, and agent entry point are in the repository. [Documentation index](README.md) · [Agent guide](../.ai/README.md)

### Phase 1 Application foundation

- [x] **SW-101 · Standardize local and test databases on PostgreSQL 18** · P0
    - **Depends on.** SW-002. **Verify.** A clean setup can migrate a local database and run the existing authentication suite against a separate disposable PostgreSQL database.
    - **Evidence.** Fresh migrations and all 12 authentication tests passed on local PostgreSQL 18.6. A deliberately misdirected test run was rejected before refreshing the database. [Development setup](DEVELOPMENT.md#test-database)
- [x] **SW-102 · Establish the module conventions and application shell** · P1
    - **Depends on.** SW-002. **Verify.** Starter authentication, settings, and navigation still work. Named routes generate Wayfinder helpers, and new modules can use the documented layout and test conventions.
    - **Evidence.** The production build generated Wayfinder routes. Desktop and mobile Chromium checks passed for registration, the dashboard, profile settings, and closing the mobile navigation after choosing a page. [Module conventions](ARCHITECTURE.md#where-code-belongs)
- [x] **SW-103 · Make the CI quality gate reproducible** · P0
    - **Depends on.** SW-101, SW-102. **Verify.** A clean CI run installs from lockfiles and passes PHP formatting and static analysis, frontend checks, TypeScript, PostgreSQL-backed Pest tests, and a production asset build.
    - **Evidence.** `npm run build` and `composer ci:check` passed locally with 25 tests passed and two skipped because two-factor authentication is disabled. GitHub Actions passed the lockfile install, build, and PostgreSQL quality gate on the implementation commit. [Staging CI](https://github.com/KiraQiez/Stockwise/actions/runs/46277597266)

### Phase 2 Identity and audit

The production asset build and local quality gate passed with 45 tests and 233 assertions. The implementation also passed hosted CI. [Staging CI](https://github.com/KiraQiez/Stockwise/actions/runs/46281726776)

- [x] **SW-201 · Establish role and permission storage** · P0
    - **Depends on.** SW-103 and Spatie dependency approval. **FR-001.** Confirm Composer resolution, then implement the capability registry and default roles. **Verify.** Seeding twice keeps custom grants and registers each capability once. Unregistered grants confer no access.
    - **Evidence.** Composer resolved Spatie Laravel Permission 8.5.1. PostgreSQL tests cover idempotent seeding, preserved custom grants, and rejection of unregistered and direct grants.
- [x] **SW-202 · Approve staff and manage account status** · P0
    - **Depends on.** SW-201, SW-205. **FR-001.** Deliver verified signup, approval with role assignment, secure recovery, and deactivation. **Verify.** Pending accounts cannot reach operational pages. Deactivation invalidates sessions and remember tokens.
    - **Evidence.** PostgreSQL tests and the desktop browser flow covered email verification, pending access, approval, secure password setup, and audited deactivation. Tests also verify session revocation and reactivation.
- [x] **SW-203 · Manage custom roles and delegation** · P0
    - **Depends on.** SW-201, SW-202. **FR-001.** Provide role management, effective permission views, and assignment controls. **Verify.** Revocation applies to an existing session and administrators cannot grant privileges beyond their authority.
    - **Evidence.** Tests cover role creation, delegation limits, updates, revocation, and deletion rules. The browser flow created a role using the grouped permissions editor.
- [x] **SW-204 · Protect privileged administration** · P0
    - **Depends on.** SW-202, SW-203. **FR-001.** Bootstrap the first Super Admin and require MFA and recent password confirmation for privileged administration. **Verify.** Concurrent changes cannot remove the last eligible Super Admin.
    - **Evidence.** Tests cover bootstrap, session MFA proof, recovery code use, password confirmation, and the last Super Admin invariant. Two PostgreSQL connections verified that the second deactivation waits for the lock and then rejects removing the last eligible administrator.
- [x] **SW-205 · Record and review sensitive changes** · P0
    - **Depends on.** SW-201. **Verify.** A test mutation commits with actor and operation details. A failed mutation leaves no successful audit record, sensitive fields are excluded, and history requires authorization. Identity tasks attach the writer to their account and role changes.
    - **Evidence.** Tests cover transactional audit history, redaction, authorized filtering, and actor and subject attribution. The Phase 2 audit history page passed desktop and mobile browser checks before it was removed from the showcase.

### Phase 3 Catalog and warehouse

Follow-up work added optional warehouse manager assignment, full-width create forms, live warehouse and product previews, and private product images. The latest verification passed 77 tests and 664 assertions. Browser checks covered desktop and mobile previews and image upload and replacement against a local S3-compatible service. Local installations use private filesystem storage by default. [Product image storage](DEVELOPMENT.md#product-image-storage)

- [x] **SW-301 · Maintain products, categories, and units** · P1
    - **Depends on.** Phase 2. **FR-002.** **Verify.** Authorized staff can create, search, and edit catalog records. Duplicate SKUs are rejected and a used product’s base unit is preserved.
    - **Evidence.** PostgreSQL feature tests cover canonical SKU uniqueness, decimal precision, reference maintenance, and the product history guard. The desktop browser flow created references and a product, edited it, searched for it, and archived it.
- [x] **SW-302 · Maintain warehouses and storage locations** · P1
    - **Depends on.** Phase 2. **FR-002.** **Verify.** A location code is unique within its warehouse. Inactive warehouses and locations are ineligible for new operational work.
    - **Evidence.** PostgreSQL tests cover warehouse and location code uniqueness, scoped writes, transit protections, and physical-work eligibility. The mobile browser flow created a warehouse and location and verified transit and archive states.
- [x] **SW-303 · Archive master data safely** · P0
    - **Depends on.** SW-301, SW-302. **FR-002.** **Verify.** Archived records remain visible in history. The guard for live stock and open work is exercised when Inventory and order workflows are integrated in Phases 4 and 5.
    - **Evidence.** Tests exercise blocked archival with simulated dependencies, retained detail pages, and rollback of master data and audit together. Fresh PostgreSQL migrations and an upgrade from a seeded Phase 2 database passed. The full suite passed with 74 tests and 609 assertions, along with the production build, frontend checks, Pint, and PHPStan.

### Phase 4 Inventory

The Inventory workspace covers stand-alone receipts and dispatches, transfers, reservations, movement history, physical counts, linked corrections, and low-stock thresholds. Local verification used PostgreSQL 18, the full Pest suite, Pint, PHPStan, the production build, lint, and TypeScript. A seeded Phase 3 database upgraded with the documented Inventory grants. Desktop and mobile browser flows covered stock posting, transfer dispatch and resolution, reservation dispatch and release, counts, and thresholds.

- [x] **SW-401 · Establish location balances and the movement ledger** · P0
    - **Depends on.** Phase 3. **FR-003–FR-006.** **Verify.** PostgreSQL enforces unique product/location balances and rejects negative or inconsistent on-hand and reserved quantities. Posted movements retain their origins.
    - **Evidence.** PostgreSQL migrations install the balance and ledger constraints. Concurrent first receipts shared one balance row, and movement records identify the actor, operation and origin.
- [x] **SW-402 · Post receipts, dispatches, and adjustments** · P0
    - **Depends on.** SW-401. **FR-003, FR-005, FR-006.** **Verify.** Identical retries post once, conflicting retries are rejected, and a failed write rolls back balance, ledger, and audit. Competing dispatches cannot oversell.
    - **Evidence.** Tests cover normalized retries, conflicting payloads, authorization on replay, competing dispatches, and transaction rollback when audit recording fails.
- [x] **SW-403 · Track transfers from dispatch through receipt** · P0
    - **Depends on.** SW-402. **FR-004.** **Verify.** Dispatch moves stock into transit. Partial receipt adds only the confirmed quantity at the destination. Return and loss resolve the remainder with a traceable posting.
    - **Evidence.** Tests and the browser flow dispatched 10, received 8, returned 1 and wrote off 1. A failed multiline dispatch rolled back every stock change and left the transfer in draft.
- [x] **SW-404 · Reserve and release available stock** · P0
    - **Depends on.** SW-402. **FR-005.** **Verify.** Competing allocations cannot reserve more than is available. Release and dispatch update reservation history and availability consistently.
    - **Evidence.** Independent PostgreSQL connections could not reserve beyond availability. A partial reserved dispatch and remainder release reconciled against balances and history.
- [x] **SW-405 · Reconcile counts and configure low-stock thresholds** · P1
    - **Depends on.** SW-403, SW-404. **FR-006.** **Verify.** Reconciliation matches balances, movements, open reservations, and transit. A stale count requires review, and corrections leave linked history.
    - **Evidence.** Tests cover stale counts, linked corrections, discrepancy detection, threshold updates, and real stock blocking master-data archival. Phase 5 will add open purchase and fulfillment work to those archive checks.

### Phase 5 Procurement and fulfillment

- [ ] **SW-501 · Manage suppliers and purchase orders** · P1
    - **Depends on.** Phase 4. **FR-003.** **Verify.** Staff can create and approve orders with valid suppliers, products, locations, and unit costs. Canceling an order closes unreceived quantities.
- [ ] **SW-502 · Receive approved purchases in parts** · P0
    - **Depends on.** SW-501. **FR-003.** **Verify.** Receiving 12 of 30 units leaves 18 open. Repeating the request changes nothing, and later receiving 18 completes the order. Over-receipt and failed posting leave order and stock consistent.
- [ ] **SW-503 · Create orders and allocate stock** · P1
    - **Depends on.** Phase 4. **FR-005.** **Verify.** A confirmed order reserves quantities from one source warehouse and shows allocated and outstanding stock by line.
- [ ] **SW-504 · Ship orders and cancel open quantities** · P0
    - **Depends on.** SW-503. **FR-005.** **Verify.** Reserve 7, ship 4, and cancel 3. On-hand falls by 4, the remainder is released, and every movement links to the order. Verify rollback and rejection of excess shipments.

### Phase 6 Analytics

- [ ] **SW-601 · Report on warehouse and inventory activity** · P1
    - **Depends on.** Phase 5. **FR-006.** **Verify.** Filtered stock, movement, low-stock, slow-moving and dead-stock, and warehouse performance reports reconcile to known transactions and show the applicable time window.
- [ ] **SW-602 · Estimate current inventory valuation** · P1
    - **Depends on.** SW-601. **FR-006.** **Verify.** Estimated valuation uses current catalog reference cost, uses exact arithmetic, and counts transit once in organization totals.
- [ ] **SW-603 · Export reports and check report performance** · P0
    - **Depends on.** SW-601, SW-602. **FR-006.** **Verify.** Authorized CSVs match screen filters and handle spreadsheet formula cells safely. Unauthorized downloads fail, and key report queries are checked with pilot-sized data.

### Phase 8 Production readiness

- [ ] **SW-801 · Review security and rehearse core workflows** · P0
    - **Depends on.** Phase 6, SW-802. **Verify.** The quality gate, PostgreSQL integrity suite, and browser checks pass. Staging users can complete approval, partial receipt, transfer receipt, and shipment. [Security](SECURITY.md)
- [ ] **SW-802 · Package and rehearse the production release** · P0
    - **Depends on.** Phase 6. **Verify.** The same Docker release runs the web, queue, and scheduler processes in staging. A migration, deployment, and application rollback are demonstrated.
- [ ] **SW-803 · Verify monitoring, backups, and restore** · P0
    - **Depends on.** SW-802. **Verify.** Confirm production hosting and mail providers, recovery objectives, retention, and alert ownership. Restore a production-like backup and reconcile the recovered ledger within the agreed objectives. [Deployment and recovery](DEPLOYMENT.md)
- [ ] **SW-804 · Run the pilot workload and prepare demonstration data** · P1
    - **Depends on.** SW-801, SW-802. **Verify.** Representative stock posting and report queries meet agreed workload, capacity, and response-time bounds. Demo data uses synthetic records and exercises the MVP workflows.
- [ ] **SW-805 · Sign off the first production release** · P0
    - **Depends on.** SW-801–SW-804. **Verify.** Record the release revision, staging results, restore evidence, and any known limitations. Confirm support and incident ownership.

### Phase 7 Intelligence

- [ ] **SW-701 · Build and evaluate a baseline demand forecast** · P1
    - **Depends on.** Phase 6 and sufficient operating history. **Verify.** The trailing 28-day baseline can be reproduced, distinguishes sparse history from zero demand, and reports backtest error.
- [ ] **SW-702 · Suggest reorders and flag anomalies** · P1
    - **Depends on.** SW-701. **Verify.** Suggestions show lead time, safety stock, availability, and confirmed inbound. Anomaly flags show the triggering rule and evidence.
- [ ] **SW-703 · Publish explainable insights for staff review** · P1
    - **Depends on.** SW-702. **Verify.** Scheduled refreshes can be repeated without duplicate results. Only authorized users see insights, and any stock or purchasing decision goes through the usual authorized workflow.
