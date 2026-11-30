<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\PermissionRegistrar;

return new class extends Migration
{
    public function up(): void
    {
        $grants = [
            'inventory.view' => ['Administrator', 'Warehouse Manager', 'Warehouse Staff', 'Procurement Officer'],
            'inventory.receive' => ['Administrator', 'Warehouse Manager', 'Warehouse Staff'],
            'inventory.dispatch' => ['Administrator', 'Warehouse Manager', 'Warehouse Staff'],
            'inventory.transfer_receive' => ['Administrator', 'Warehouse Manager', 'Warehouse Staff'],
            'inventory.adjust' => ['Administrator', 'Warehouse Manager'],
            'inventory.transfer' => ['Administrator', 'Warehouse Manager'],
            'inventory.reconcile' => ['Administrator', 'Warehouse Manager'],
            'inventory.manage_thresholds' => ['Administrator', 'Warehouse Manager'],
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
            'inventory.view', 'inventory.receive', 'inventory.dispatch', 'inventory.transfer_receive', 'inventory.adjust', 'inventory.transfer', 'inventory.reconcile', 'inventory.manage_thresholds',
        ])->delete();

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
};
