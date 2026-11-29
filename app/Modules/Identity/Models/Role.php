<?php

namespace App\Modules\Identity\Models;

use Spatie\Permission\Models\Role as PermissionRole;

/**
 * @property int $id
 * @property string $name
 * @property string|null $description
 * @property bool $is_system
 */
class Role extends PermissionRole
{
    public const string SUPER_ADMIN = 'Super Admin';

    protected function casts(): array
    {
        return ['is_system' => 'boolean'];
    }
}
