<?php

namespace App\Modules\Audit;

enum AuditEvent: string
{
    case UserRegistered = 'user.registered';
    case UserCreated = 'user.created';
    case UserVerified = 'user.verified';
    case UserUpdated = 'user.updated';
    case UserApproved = 'user.approved';
    case UserDeactivated = 'user.deactivated';
    case UserDeleted = 'user.deleted';
    case UserReactivated = 'user.reactivated';
    case UserPasswordChanged = 'user.password_changed';
    case UserResetRequested = 'user.reset_requested';
    case UserRolesChanged = 'user.roles_changed';
    case UserMfaEnabled = 'user.mfa_enabled';
    case UserMfaDisabled = 'user.mfa_disabled';
    case RoleCreated = 'role.created';
    case RoleUpdated = 'role.updated';
    case RoleDeleted = 'role.deleted';

    public function subjectType(): string
    {
        return match ($this) {
            self::RoleCreated, self::RoleUpdated, self::RoleDeleted => 'role',
            default => 'user',
        };
    }

    /** @return list<string> */
    public function detailKeys(): array
    {
        return match ($this) {
            self::UserUpdated => ['name_changed', 'email_changed', 'username_changed'],
            self::UserApproved, self::UserRolesChanged => ['previous_role_ids', 'role_ids'],
            self::RoleCreated, self::RoleUpdated, self::RoleDeleted => ['name_changed', 'description_changed', 'previous_permission_ids', 'permission_ids'],
            default => [],
        };
    }
}
