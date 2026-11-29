# Implementation status

Last reviewed 2026-11-30.

| Area                         | Status                                                                                                                                                                                                           |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase 0                      | Complete. Product scope, architecture, security, module specifications, diagrams, and architecture decisions are documented.                                                                                     |
| Phase 1                      | Complete on `staging`. The StockWise shell and PostgreSQL 18 development, test, and CI setup are in place. [Phase 1 evidence](../docs/ROADMAP.md#phase-1-application-foundation)                                 |
| Phase 2                      | Complete on `staging`. Verified signup, staff approval, custom roles, privileged MFA, and identity audit history are implemented and verified. [Phase 2 evidence](../docs/ROADMAP.md#phase-2-identity-and-audit) |
| Next implementation phase    | Phase 3, Catalog and Warehouse. [Roadmap](../docs/ROADMAP.md#phase-3-catalog-and-warehouse)                                                                                                                      |
| Runtime setup                | An intended environment needs the identity migrations, capability seed, a mail sender, and first-administrator setup. [First administrator](../docs/DEVELOPMENT.md#first-administrator)                          |
| Pending production decisions | Confirm pilot workload, hosting and mail providers, retention, and recovery targets before release.                                                                                                              |

Use the [development guide](../docs/DEVELOPMENT.md) for current setup and the [starter baseline](reference/BASELINE.md) for the Phase 0 snapshot.
