# ADR 0001 · Modular monolith

**Status.** Accepted.

## Context

StockWise has nine business responsibilities, a small engineering team, and stock workflows that need transactions spanning orders and inventory. The Laravel React starter already provides web entry points, authentication, and tooling.

## Decision

Use one Laravel codebase, release, and application database. Place new business code in domain modules and keep ordinary Laravel routes, migrations, factories, providers, and framework setup in discoverable locations. Keep the existing user model, Fortify integration, and starter frontend conventions.

## Alternatives and consequences

Grouping all code by Laravel layer would be easy initially and make ownership less visible as features grow. Separately deployed services would permit independent releases and add network dependencies, independent data ownership, and cross-service coordination to stock workflows. The chosen structure makes ownership visible and permits atomic local operations. Its PHP boundaries depend on discipline in module interfaces and code review. Future multi-tenancy would require coordinated schema and authorization changes. See [Architecture](../../../docs/ARCHITECTURE.md).
