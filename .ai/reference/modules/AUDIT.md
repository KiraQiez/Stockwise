# Audit

Audit owns append-only activity history and a small writer shared by modules. The showcase records audit events in the background. The history screen and its read capability are deferred. A dedicated module gives review access, payload shape, retention, and database grants a clear owner. Inventory’s ledger remains the source of stock history. Operational logs handle errors, security signals, and diagnostics.

| Area                | Contract                                                                                                                                            |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Data                | `audit_records` with action, actor or system context, subject and operation identifiers, UTC time, and allowlisted change details                   |
| Actions and queries | Append an audit record in the caller's transaction, query authorized history by actor, subject, action and time, and display safe context on detail |
| Dependencies        | Laravel database and actor identity. Domain modules pass identifiers through the writer.                                                            |
| Permissions         | `audit.view`. The writer is available to authorized business workflows through the application.                                                     |
| Events              | Required records are written synchronously. A future external feed would use its own delivery design.                                               |

## Record policy

- Record successful changes to accounts, privileges, stock operations, order approvals and postings, and key master data. Include the operation and affected record identifiers. Store minimal before and after details when they establish what changed.
- Write audit and business state in the same transaction for required mutations. A failed audit write rolls back the mutation. Give the runtime principal read and insert access to audit records.
- Keep credentials, tokens, request bodies, and unnecessary personal details out of audit payloads. Route authentication failures and denied authorization attempts to protected operational security logs.
- Paginate history and use event time plus a stable ID for ordering. Set retention as part of production readiness and include audit in backup and restore verification.

## Acceptance tests

Assert a successful business change writes the expected actor, subject, and correlation, and that the record is absent after rollback. Test payload redaction. When the history screen returns, test denied history access and approved filters.
