# Implementation status

Last reviewed 2026-11-29.

| Area                      | Status                                                                                                                                                                                                                                          |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase 0                   | Complete. Product scope, architecture, security, module specifications, diagrams, and architecture decisions are documented.                                                                                                                    |
| Phase 1                   | Complete on `staging`. The StockWise application shell and PostgreSQL 18 development and test setup are in place. The clean GitHub Actions build and quality gate passed. [Phase 1 evidence](../docs/ROADMAP.md#phase-1-application-foundation) |
| Current application       | Fortify registration, login, recovery, and settings are present. Account approval, role management, and business modules are planned.                                                                                                           |
| Next implementation phase | Phase 2, identity and audit. [Roadmap](../docs/ROADMAP.md#phase-2-identity-and-audit)                                                                                                                                                           |
| Known gaps                | Email verification and MFA are disabled in the starter. Production Docker packaging and provisioning are planned for Phase 8.                                                                                                                   |
| Pending decisions         | Phase 2 dependency approval and resolution for Spatie. Confirm pilot workload, hosting and mail providers, retention, and recovery targets before release.                                                                                      |

Use the [development guide](../docs/DEVELOPMENT.md) for current setup and the [starter baseline](reference/BASELINE.md) for the Phase 0 snapshot.
