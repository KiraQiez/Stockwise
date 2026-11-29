# Security

StockWise is a GitHub showcase with a fixed roster of demo sign-ins, role management, and identity audit history. Use synthetic data with the demo credentials. Deployment controls and audit coverage for later business modules are tracked in the roadmap. [Roadmap](ROADMAP.md)

## Threat model

StockWise protects staff accounts, business documents, stock history, and exports. The main risks are account takeover, unauthorized stock or permission changes, and disclosure through exports, logs, or backups. Access is organization-wide within each user’s granted permissions, so approving accounts and reviewing role grants are important operational controls.

| Threat                                       | Control                                                                                                                                                                                             |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Account takeover or premature activation     | Fixed demo sign-in roster, disabled registration and user creation, Laravel password hashing and recovery, throttling, and recent password checks                                                   |
| Unauthorized changes or privilege escalation | Deny by default, enforce explicit capabilities and resource policies, constrain delegation, protect the last authorized Super Admin, and check active status and current grants on backend requests |
| Cross-site request forgery or session theft  | Use Laravel web CSRF protection, regenerate sessions at authentication and invalidate them as needed, and use secure, HTTP-only session cookies over TLS                                            |
| Injection, unsafe input, or mass assignment  | Validate inputs and status transitions, use Eloquent or bound SQL, allowlist user-selectable filters and sort keys, and explicitly permit writable fields                                           |
| Cross-site scripting or unsafe export        | Escape rendered content, avoid unsanitized HTML, validate outbound URLs, and neutralize user-controlled spreadsheet formula cells in CSV                                                            |
| Silent stock or administrative changes       | Use transactional append-only stock and audit records, restrictive database grants, reasoned compensation, and actor and source traceability                                                        |
| Sensitive logs, exports, or backups          | Select only required fields, redact protected values, authorize exports from current grants, and restrict and encrypt backups                                                                       |
| Dependency or runtime compromise             | Review Composer, npm, and GitHub Actions advisories, resolve or document findings, keep images patched, and expose the public web root only                                                         |

## Account and audit controls

Use the demo seeder for account creation and the application for deactivating accounts, changing permissions and privileged settings, and recovering access. Password flows stay with Fortify. Sign-in and password recovery are rate-limited. Verify the behavior of inactive sessions and preserve the [last-administrator invariant](../.ai/reference/RBAC.md#delegation-and-revocation).

Administrative access requires an active account with the relevant capabilities. Administrative writes also require password confirmation within the last 15 minutes. The demo seeder assigns the showcase roles, including Super Admin. [Demo accounts](DEVELOPMENT.md#demo-accounts)

Record successful security-sensitive and business mutations through [Audit](../.ai/reference/modules/AUDIT.md). Route rejected authentication and authorization activity to protected security logs with safe context. Exclude passwords, secret keys, reset links or tokens, MFA secrets and recovery codes, session data, and unnecessary request payloads. Restrict audit readers and investigate unexpected admin actions, repeated denied operations, and stock or report discrepancies.

## Environment and incident response

Use distinct secrets and databases for environments. Inject production secrets at runtime, keep debug and developer tooling disabled, and limit database network exposure and runtime-role grants. Give the deployment principal migration access separately. Configure TLS and trusted proxies so secure cookies, redirect URLs, and client IP throttling behave as intended.

During an incident, preserve logs and operation identifiers, restrict the affected access path, revoke sessions or rotate credentials where appropriate, and reconcile affected stock against the ledger before correcting it. Assign production and incident ownership before launch. Agree on audit, log, and backup retention and restrict production-data copies. See [Deployment and recovery](DEPLOYMENT.md).
