# Security

This guide describes the controls required for the first production release. Staff approval, role management, privileged MFA, and identity audit history are implemented. Deployment controls and audit coverage for later business modules follow the roadmap. [Roadmap](ROADMAP.md)

## Threat model

StockWise protects staff accounts, business documents, stock history, and exports. The main risks are account takeover, unauthorized stock or permission changes, and disclosure through exports, logs, or backups. Access is organization-wide within each user’s granted permissions, so approving accounts and reviewing role grants are important operational controls.

| Threat                                       | Control                                                                                                                                                                                             |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Account takeover or premature activation     | Fortify email verification, approval, Laravel password hashing and password broker, throttling, privileged MFA and recent password checks                                                           |
| Unauthorized changes or privilege escalation | Deny by default, enforce explicit capabilities and resource policies, constrain delegation, protect the last authorized Super Admin, and check active status and current grants on backend requests |
| Cross-site request forgery or session theft  | Use Laravel web CSRF protection, regenerate sessions at authentication and invalidate them as needed, and use secure, HTTP-only session cookies over TLS                                            |
| Injection, unsafe input, or mass assignment  | Validate inputs and status transitions, use Eloquent or bound SQL, allowlist user-selectable filters and sort keys, and explicitly permit writable fields                                           |
| Cross-site scripting or unsafe export        | Escape rendered content, avoid unsanitized HTML, validate outbound URLs, and neutralize user-controlled spreadsheet formula cells in CSV                                                            |
| Silent stock or administrative changes       | Use transactional append-only stock and audit records, restrictive database grants, reasoned compensation, and actor and source traceability                                                        |
| Sensitive logs, exports, or backups          | Select only required fields, redact protected values, authorize exports from current grants, and restrict and encrypt backups                                                                       |
| Dependency or runtime compromise             | Review Composer, npm, and GitHub Actions advisories, resolve or document findings, keep images patched, and expose the public web root only                                                         |

## Account and audit controls

Use approved workflows for creating and deactivating accounts, changing permissions and privileged settings, and recovering access. Password and MFA flows stay with Fortify. Rate-limit public signup, verification, sign-in, password recovery, and sensitive administrative actions. Verify the behavior of pending and inactive sessions and preserve the [last-administrator invariant](../.ai/reference/RBAC.md#delegation-and-revocation).

Administrative access requires an active, verified account and a session that proved MFA. Administrative writes also require password confirmation within the last 15 minutes. Use the first-administrator setup to assign the initial Super Admin. [First administrator](DEVELOPMENT.md#first-administrator)

Record successful security-sensitive and business mutations through [Audit](../.ai/reference/modules/AUDIT.md). Route rejected authentication and authorization activity to protected security logs with safe context. Exclude passwords, secret keys, reset links or tokens, MFA secrets and recovery codes, session data, and unnecessary request payloads. Restrict audit readers and investigate unexpected admin actions, repeated denied operations, and stock or report discrepancies.

## Environment and incident response

Use distinct secrets and databases for environments. Inject production secrets at runtime, keep debug and developer tooling disabled, and limit database network exposure and runtime-role grants. Give the deployment principal migration access separately. Configure TLS and trusted proxies so secure cookies, redirect URLs, and client IP throttling behave as intended.

During an incident, preserve logs and operation identifiers, restrict the affected access path, revoke sessions or rotate credentials where appropriate, and reconcile affected stock against the ledger before correcting it. Assign production and incident ownership before launch. Agree on audit, log, and backup retention and restrict production-data copies. See [Deployment and recovery](DEPLOYMENT.md).
