# ADR 0003 · In-process module communication

**Status.** Accepted.

## Context

Orders and inventory must agree immediately after posting. Notifications, enrichment, and insight refresh have different delivery and latency needs.

## Decision

Expose explicit in-process actions and queries owned by each module. Use a shared PostgreSQL transaction for related state changes and required audit records. Publish events after commit for secondary work and process queued work idempotently.

## Alternatives and consequences

Synchronous calls for every side effect would couple request latency and business success to unrelated operations. Making required postings asynchronous would introduce periods of mismatched order, stock, and audit state. An internal broker would add operational cost. The chosen design keeps required writes atomic and gives secondary work independent retries. Revisit event publication durability before making any downstream integration depend on guaranteed delivery. See [Module dependencies](../diagrams/module-dependencies.md).
