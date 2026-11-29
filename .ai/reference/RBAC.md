# Role-based access control

StockWise uses Spatie Laravel Permission v8 with the Fortify `web` guard. A user can hold multiple roles and receives their combined registered grants. Grants apply across all warehouses. StockWise owns user status, which grants can be delegated, and authorization for specific records and transitions. [Authorization decision](adr/0004-authorization-strategy.md)

## Capability registry and initial grants

Declare capability identifiers in code using `module.verb` and seed implemented capabilities idempotently. Keep administrator edits to ordinary roles across deployments. Reconcile the protected Super Admin role with the registered catalog. Authorize business actions by capability and require a matching policy for record-specific actions. The UI may customize which permissions belong to each role. The capability catalog itself is maintained by the application.

This matrix defines initial grants as capabilities ship. Phase 2 seeds only the account, role, and audit capabilities. Super Admin receives all implemented capabilities. Future modules register their own implemented capabilities and default grants while preserving existing customizations.

| Capabilities                                                                                                                                 | Other initial roles                                                    |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `users.view`, `users.create`, `users.update`, `users.approve`, `users.deactivate`, `users.reset_password`                                    | Administrator                                                          |
| `roles.view`, `roles.create`, `roles.update`, `roles.delete`, `roles.assign`, `roles.manage_permissions`                                     | Administrator                                                          |
| `roles.manage_protected`                                                                                                                     | Reserved for Super Admin                                               |
| `products.view`                                                                                                                              | Administrator, Warehouse Manager, Warehouse Staff, Procurement Officer |
| `products.create`, `products.update`, `products.archive`                                                                                     | Administrator                                                          |
| `warehouses.view`                                                                                                                            | Administrator, Warehouse Manager, Warehouse Staff, Procurement Officer |
| `warehouses.manage`                                                                                                                          | Administrator, Warehouse Manager                                       |
| `inventory.view`                                                                                                                             | Administrator, Warehouse Manager, Warehouse Staff, Procurement Officer |
| `inventory.receive`, `inventory.dispatch`, `inventory.transfer_receive`                                                                      | Administrator, Warehouse Manager, Warehouse Staff                      |
| `inventory.adjust`, `inventory.transfer`, `inventory.reconcile`, `inventory.manage_thresholds`                                               | Administrator, Warehouse Manager                                       |
| `procurement.view`, `procurement.manage_suppliers`, `procurement.create`, `procurement.approve`, `procurement.receive`, `procurement.cancel` | Administrator, Procurement Officer                                     |
| `fulfillment.view`, `fulfillment.dispatch`                                                                                                   | Administrator, Warehouse Manager, Warehouse Staff                      |
| `fulfillment.create`, `fulfillment.allocate`, `fulfillment.cancel`                                                                           | Administrator, Warehouse Manager                                       |
| `analytics.view`, `analytics.export`                                                                                                         | Administrator, Analyst                                                 |
| `intelligence.view`                                                                                                                          | Administrator, Analyst when Intelligence ships                         |
| `audit.view`                                                                                                                                 | Administrator                                                          |

Administrator defaults include operational grants so routine delegation can work within the actor's own authority. Use narrower custom roles where operational or administrative duties are limited. The capability for a workflow authorizes its documented Inventory action on behalf of the owning module. For example, `procurement.receive` permits posting an approved purchase receipt, while `inventory.receive` permits stand-alone receiving. Public Inventory actions still enforce their domain invariants.

## Account lifecycle

1. **Pending.** Public signup creates a pending record. The user can verify their email, view their status, sign out, and use password recovery. Operational access is denied.
2. **Active.** An administrator with approval and role-assignment authority reviews a verified applicant, assigns at least one eligible role, and approves in one audited action. Administrators may create a pending account and send a secure setup link. They do not choose or see the user's password.
3. **Inactive.** Deactivation blocks sign-in, expires active database sessions and remember tokens, and retains the account and its history. Reactivation checks the resulting effective permissions and the administrator's authority over them. Account closure uses the same deactivation flow.

Preserve Fortify signup, login, reset, and settings entry points where they fit this lifecycle. Require verification and active status for protected application routes. A changed email requires verification before access resumes. Use Fortify's MFA and recent password confirmation for privileged administration. Validate status at authentication and on protected requests.

## Delegation and revocation

- Require the relevant administration capability and recheck current database grants inside the sensitive mutation. The actor must be authorized over the target's effective privileges and the capabilities affected by a role or membership change. Treat account activation, password reset, email and MFA changes, grant edits, and role deletion as security-sensitive changes.
- Block self-grants and edits to roles held by the actor. Reserve protected role assignments and management of protected accounts for authorized Super Admins. The protected role has an immutable identifier. Seeded defaults remain available. Only unassigned custom roles are eligible for deletion.
- Serialize changes that can affect protected authority and check the post-change state. After controlled bootstrap, preserve at least one active, verified, MFA-enrolled Super Admin across concurrent role removals, deactivations, and changes to verification or MFA.
- Apply revocations on the next protected server request, even when the session stays signed in. Use request-local permission caching and fresh user and permission state for permission-aware jobs. Record successful security changes within their transaction and send denied or suspicious attempts to security logging.

At the UI, group capabilities by module, support selecting and clearing each group, and show the role's assigned users plus an account's effective permissions. Filter controls according to policy results and give a reason when a system role or protected account cannot be edited. Check the same controls through direct requests. [Identity workflows](modules/IDENTITY.md), [Security](../../docs/SECURITY.md), [Spatie cache behavior](https://spatie.be/docs/laravel-permission/v8/advanced-usage/cache)
