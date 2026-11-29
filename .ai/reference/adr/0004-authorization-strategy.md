# ADR 0004 · Authorization strategy

**Status.** Accepted and implemented in Phase 2. Composer locked Spatie Laravel Permission 8.5.1 following approval.

## Context

StockWise needs staff signup approval and roles that administrators can customize. Permissions represent application capabilities. The team needs reliable revocation and protection against privilege escalation and administrative lockout.

## Decision

Use Fortify for authentication and recommend Spatie Laravel Permission v8 for organization-wide role grants, using the `web` guard. Enforce current capabilities and resource rules with Laravel policies and gates. StockWise owns account status, delegation ceilings, the protected role, the last eligible Super Admin invariant, and security audit.

## Alternatives and consequences

A custom RBAC schema offers direct control and makes the team responsible for role resolution, persistence, cache behavior, and integration with Laravel authorization. Fixed roles would simplify storage and fail the requirement for custom role composition. The package reduces standard RBAC work while adding a dependency and a permission-cache lifecycle to verify. Follow package compatibility and resolution checks before installation. See [RBAC](../RBAC.md) and [Spatie prerequisites](https://spatie.be/docs/laravel-permission/v8/prerequisites).
