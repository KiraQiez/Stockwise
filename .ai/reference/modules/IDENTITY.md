# Identity and Access Management

Identity owns account status, roles, and effective permissions. Fortify continues to own authentication and credential workflows. The [RBAC design](../RBAC.md) is authoritative for capability grants and delegation.

| Area                | Contract                                                                                                                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Data                | `users` and the package's role, permission, and assignment tables. Use Laravel's existing session and password broker storage.                                                          |
| Actions and queries | List and filter users, show roles and effective permissions, update, deactivate, reactivate, request secure reset, create or edit custom roles, assign roles, and sync role permissions |
| Dependencies        | Existing Fortify provider, User model and settings, Laravel authorization and sessions, and Audit's public writer                                                                       |
| Permissions         | `users.*` and `roles.*` from the capability registry. Standard authenticated self-service routes enforce their own state and security checks.                                           |
| Events              | Account and role changes can publish completed events after commit for secondary notifications. Required security audit records are synchronous.                                        |

## Workflows and edge cases

- Visitors sign in with seeded demo accounts. Public signup and administrative user creation are disabled. Administrators can assign roles to existing accounts.
- List and filter users by full name, username, email, status, or role. Administrators can edit usernames, and multiple accounts can share a username. Accounts without a saved username display the part of the email address before `@`. Use the Access & Permission area to switch between Users and Roles. Show effective permissions on account detail and member counts in the Roles list. Keep passwords and credential material out of props and audit payloads.
- Use protected administration rules for sensitive changes, including ones reachable through settings. Deactivation invalidates sessions and remember tokens. A protected update must preserve an eligible Super Admin.
- Recheck current authority for every delegated mutation. Preserve ordinary role edits across deploys and keep audit of successful changes. Record denied or suspicious activity through security logs.

## Acceptance tests

Cover blocked public signup, demo sign-in, inactive account requests, role CRUD and assignment, signed-in revocation, and protected role and account changes. Simulate concurrent changes affecting the last Super Admin. Verify successful mutations have audit entries and rollbacks leave no committed audit or grant change.
