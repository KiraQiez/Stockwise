# ADR 0002 · PostgreSQL and the inventory ledger

**Status.** Accepted.

## Context

StockWise needs quick stock lookups, concurrency-safe posting, and an auditable explanation for current balances. The starter supports multiple databases and currently uses SQLite for tests.

## Decision

Standardize on one PostgreSQL 18 database. Maintain transactionally updated location balances and an append-only movement ledger. Record immutable stock operations with idempotency keys, use row locks for contention, enforce simple invariants in the database, and reconcile with compensations. Use catalog reference costs for operational valuation.

## Alternatives and consequences

Balance-only storage would make discrepancies hard to reconstruct. Ledger-only reads would require aggregation or another read model for frequently used availability queries. Maintaining both in a single transaction gives fast reads and history while requiring careful transaction, retry, and reconciliation coverage. PostgreSQL-backed tests are required to verify real locking and constraints. Formal costing would require additional valuation rules and data. See [Database](../DATABASE.md).
