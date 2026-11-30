<?php

namespace App\Modules\Identity;

enum Capability: string
{
    case ViewUsers = 'users.view';
    case UpdateUsers = 'users.update';
    case DeactivateUsers = 'users.deactivate';
    case ResetUserPasswords = 'users.reset_password';
    case ViewRoles = 'roles.view';
    case CreateRoles = 'roles.create';
    case UpdateRoles = 'roles.update';
    case DeleteRoles = 'roles.delete';
    case AssignRoles = 'roles.assign';
    case ManageRolePermissions = 'roles.manage_permissions';
    case ManageProtectedRoles = 'roles.manage_protected';
    case ViewProducts = 'products.view';
    case CreateProducts = 'products.create';
    case UpdateProducts = 'products.update';
    case ArchiveProducts = 'products.archive';
    case ViewWarehouses = 'warehouses.view';
    case ManageWarehouses = 'warehouses.manage';
}
