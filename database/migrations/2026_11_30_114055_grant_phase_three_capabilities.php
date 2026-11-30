<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\PermissionRegistrar;

return new class extends Migration
{
    public function up(): void
    {
        $grants = [
            'products.view' => ['Administrator', 'Warehouse Manager', 'Warehouse Staff', 'Procurement Officer'],
            'products.create' => ['Administrator'],
            'products.update' => ['Administrator'],
            'products.archive' => ['Administrator'],
            'warehouses.view' => ['Administrator', 'Warehouse Manager', 'Warehouse Staff', 'Procurement Officer'],
            'warehouses.manage' => ['Administrator', 'Warehouse Manager'],
        ];

        foreach ($grants as $permission => $roles) {
            DB::table('permissions')->insertOrIgnore([
                'name' => $permission, 'guard_name' => 'web', 'created_at' => now(), 'updated_at' => now(),
            ]);
            $permissionId = DB::table('permissions')->where('name', $permission)->where('guard_name', 'web')->value('id');
            DB::table('roles')->where('guard_name', 'web')->where('is_system', true)
                ->whereIn('name', ['Super Admin', ...$roles])
                ->pluck('id')->each(fn (int $roleId) => DB::table('role_has_permissions')->insertOrIgnore([
                    'role_id' => $roleId, 'permission_id' => $permissionId,
                ]));
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    public function down(): void
    {
        DB::table('permissions')->where('guard_name', 'web')->whereIn('name', [
            'products.view', 'products.create', 'products.update', 'products.archive', 'warehouses.view', 'warehouses.manage',
        ])->delete();

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
};
