# Implementation status

Last reviewed 2026-11-30.

| Area                         | Status                                                                                                                                                                                                                                                     |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase 0                      | Complete. Product scope, architecture, security, module specifications, diagrams, and architecture decisions are documented.                                                                                                                               |
| Phase 1                      | Complete on `staging`. The StockWise shell and PostgreSQL 18 development, test, and CI setup are in place. [Phase 1 evidence](../docs/ROADMAP.md#phase-1-application-foundation)                                                                           |
| Phase 2                      | Complete on `staging`. Custom roles, staff administration, and identity audit history are implemented. The showcase uses seven seeded demo sign-ins and public registration is disabled. [Phase 2 evidence](../docs/ROADMAP.md#phase-2-identity-and-audit) |
| Next implementation phase    | Phase 3, Catalog and Warehouse. [Roadmap](../docs/ROADMAP.md#phase-3-catalog-and-warehouse)                                                                                                                                                                |
| Runtime setup                | Run the migrations and the demo seeder locally. [Demo accounts](../docs/DEVELOPMENT.md#demo-accounts)                                                                                                                                                      |
| Pending production decisions | Confirm pilot workload, hosting and mail providers, retention, and recovery targets before release.                                                                                                                                                        |

Use the [development guide](../docs/DEVELOPMENT.md) for current setup and the [starter baseline](reference/BASELINE.md) for the Phase 0 snapshot.
