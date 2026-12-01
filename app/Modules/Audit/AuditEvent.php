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

    case ProductCreated = 'product.created';
    case ProductUpdated = 'product.updated';
    case ProductArchived = 'product.archived';
    case CategoryCreated = 'category.created';
    case CategoryUpdated = 'category.updated';
    case CategoryArchived = 'category.archived';
    case CategoryUnarchived = 'category.unarchived';
    case UnitOfMeasureCreated = 'unit_of_measure.created';
    case UnitOfMeasureUpdated = 'unit_of_measure.updated';
    case UnitOfMeasureArchived = 'unit_of_measure.archived';
    case UnitOfMeasureUnarchived = 'unit_of_measure.unarchived';
    case WarehouseCreated = 'warehouse.created';
    case WarehouseUpdated = 'warehouse.updated';
    case WarehouseArchived = 'warehouse.archived';
    case StorageLocationCreated = 'storage_location.created';
    case StorageLocationUpdated = 'storage_location.updated';
    case StorageLocationArchived = 'storage_location.archived';

    case StockPosted = 'stock.posted';
    case StockCapacityUpdated = 'stock_capacity.updated';
    case StockThresholdUpdated = 'stock_threshold.updated';

    public function subjectType(): string
    {
        return match ($this) {
            self::RoleCreated, self::RoleUpdated, self::RoleDeleted => 'role',
            self::ProductCreated, self::ProductUpdated, self::ProductArchived, self::StockCapacityUpdated => 'product',
            self::CategoryCreated, self::CategoryUpdated, self::CategoryArchived, self::CategoryUnarchived => 'category',
            self::UnitOfMeasureCreated, self::UnitOfMeasureUpdated, self::UnitOfMeasureArchived, self::UnitOfMeasureUnarchived => 'unit_of_measure',
            self::WarehouseCreated, self::WarehouseUpdated, self::WarehouseArchived => 'warehouse',
            self::StorageLocationCreated, self::StorageLocationUpdated, self::StorageLocationArchived => 'storage_location',
            self::StockPosted => 'stock_operation',
            self::StockThresholdUpdated => 'stock_threshold',
            default => 'user',
        };
    }

    /** @return list<string> */
    public function detailKeys(): array
    {
        return match ($this) {
            self::StockCapacityUpdated => ['warehouse_ids'],
            self::UserUpdated => ['name_changed', 'email_changed', 'username_changed'],
            self::UserApproved, self::UserRolesChanged => ['previous_role_ids', 'role_ids'],
            self::RoleCreated, self::RoleUpdated, self::RoleDeleted => ['name_changed', 'description_changed', 'previous_permission_ids', 'permission_ids'],
            self::WarehouseCreated, self::WarehouseUpdated => ['manager_changed', 'manager_ids'],
            self::ProductCreated, self::ProductUpdated => ['image_changed'],
            default => [],
        };
    }
}
