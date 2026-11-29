# Implementation status

Last reviewed 2026-11-29.

| Area                      | Status                                                                                                                                                                                              |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase 0                   | The architecture and product choices are approved. The repository contains the documentation baseline, module specifications, diagrams, and ADRs.                                                   |
| Current application       | Laravel React starter kit. Fortify registration, login, recovery, and settings are present. Business modules, approval, RBAC, and the warehouse ledger are planned.                                 |
| Next implementation phase | Phase 1, application foundation. See the [Roadmap](../docs/ROADMAP.md#phase-1-application-foundation).                                                                                              |
| Known gaps                | The environment template and test suite default to SQLite. PostgreSQL-backed CI, production Docker packaging, and provisioning are pending. Email verification and MFA are disabled in the starter. |
| Pending decisions         | Phase 2 dependency approval and resolution for Spatie. Confirm pilot workload, hosting and mail providers, retention, and recovery targets before release.                                          |

The [starter baseline](reference/BASELINE.md) records the installed stack and starter behavior. Route discovery and TypeScript checking passed during planning. The database-backed test suite was outside the documentation-stage verification.
