<?php

namespace App\Modules\Identity;

enum Capability: string
{
    case ViewUsers = 'users.view';
    case CreateUsers = 'users.create';
    case UpdateUsers = 'users.update';
    case ApproveUsers = 'users.approve';
    case DeactivateUsers = 'users.deactivate';
    case ResetUserPasswords = 'users.reset_password';
    case ViewRoles = 'roles.view';
    case CreateRoles = 'roles.create';
    case UpdateRoles = 'roles.update';
    case DeleteRoles = 'roles.delete';
    case AssignRoles = 'roles.assign';
    case ManageRolePermissions = 'roles.manage_permissions';
    case ManageProtectedRoles = 'roles.manage_protected';
    case ViewAudit = 'audit.view';
}
