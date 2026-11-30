# Role-based access control

StockWise uses Spatie Laravel Permission v8 with the Fortify `web` guard. A user can hold multiple roles and receives their combined registered grants. Grants apply across all warehouses. StockWise owns user status, which grants can be delegated, and authorization for specific records and transitions. [Authorization decision](adr/0004-authorization-strategy.md)

## Capability registry and initial grants

Declare capability identifiers in code using `module.verb` and seed implemented capabilities idempotently. Keep administrator edits to ordinary roles across deployments. Reconcile the protected Super Admin role with the registered catalog. Authorize business actions by capability and require a matching policy for record-specific actions. The UI may customize which permissions belong to each role. The capability catalog itself is maintained by the application.

This matrix defines initial grants as capabilities ship. The showcase seeds the implemented Identity, Catalog, Warehouse, and Inventory capabilities. Super Admin receives all implemented capabilities. Future modules register their own implemented capabilities and default grants while preserving existing customizations.

| Capabilities                                                                                                                                 | Other initial roles                                                    |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `users.view`, `users.update`, `users.deactivate`, `users.reset_password`                                                                     | Administrator                                                          |
| `roles.view`, `roles.create`, `roles.update`, `roles.delete`, `roles.assign`, `roles.manage_permissions`                                     | Administrator                                                          |
| `roles.manage_protected`                                                                                                                     | Super Admin by default                                                 |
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

Administrator defaults include operational grants so routine delegation can work within the actor's own authority. Use narrower custom roles where operational or administrative duties are limited. The capability for a workflow authorizes its documented Inventory action on behalf of the owning module. For example, `procurement.receive` permits posting an approved purchase receipt, while `inventory.receive` permits stand-alone receiving. Public Inventory actions still enforce their domain invariants.

## Account lifecycle

1. **Active.** The demo seeder creates accounts with their initial roles. Administrators can assign roles and reactivate eligible accounts.
2. **Inactive.** Deactivation blocks sign-in, expires active database sessions and remember tokens, and retains the account and its history. Reactivation checks the resulting effective permissions and the administrator's authority over them. Account closure uses the same deactivation flow.

3. **Deleted.** Administrators with `users.deactivate` can soft delete accounts they manage after confirming their password. Deletion revokes sessions and reset tokens and retains the account history. It cannot remove the last active demo Super Admin or target the administrator’s own account.

User creation and public registration are disabled in the showcase. Records from the former pending workflow migrated to inactive without gaining access.

Use Fortify for sign-in, password confirmation, and recovery. The configured demo roster is the only set of email addresses accepted at sign-in. Demo addresses remain fixed and the seeder assigns roles to newly created fixtures. Public registration, email verification, and MFA are disabled.

## Delegation and revocation

- Require the relevant administration capability and recheck current database grants inside the sensitive mutation. The actor must be authorized over the target's effective privileges and the capabilities affected by a role or membership change. Treat account activation, password reset, email changes, grant edits, and role deletion as security-sensitive changes.
- Block self-grants and edits to roles held by the actor. Reserve assignment of the built-in Super Admin role and management of its members for authorized Super Admins. The built-in role has an immutable identifier. Super Admins can delegate `roles.manage_protected`. Delegates can manage custom roles and accounts with that grant when they also hold the relevant action capability and cover the target’s other grants. Seeded defaults remain available. Only unassigned custom roles are eligible for deletion.
- Serialize changes that can affect protected authority and check the post-change state. Preserve at least one active Super Admin on the demo roster across concurrent role removals and deactivations.
- Apply revocations on the next protected server request, even when the session stays signed in. Use request-local permission caching and fresh user and permission state for permission-aware jobs. Record successful security changes within their transaction and send denied or suspicious attempts to security logging.

At the UI, group capabilities by module, support selecting and clearing each group, and show role member counts and each account’s effective permissions. Filter controls according to policy results and give a reason when a system role or protected account cannot be edited. Check the same controls through direct requests. [Identity workflows](modules/IDENTITY.md), [Security](../../docs/SECURITY.md), [Spatie cache behavior](https://spatie.be/docs/laravel-permission/v8/advanced-usage/cache)
