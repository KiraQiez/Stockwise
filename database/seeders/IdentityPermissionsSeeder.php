<?php

namespace Database\Seeders;

use App\Modules\Identity\Capability;
use App\Modules\Identity\Models\Role;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Permission;

class IdentityPermissionsSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function (): void {
            $permissions = collect(Capability::cases())->mapWithKeys(fn (Capability $capability): array => [
                $capability->value => Permission::findOrCreate($capability->value, 'web'),
            ]);

            $superAdmin = Role::query()->firstOrCreate(['name' => Role::SUPER_ADMIN, 'guard_name' => 'web'], ['is_system' => true]);
            $superAdmin->forceFill(['is_system' => true])->save();
            $superAdmin->syncPermissions($permissions->values());

            $administrator = Role::query()->firstOrCreate(['name' => 'Administrator', 'guard_name' => 'web'], ['is_system' => true]);

            if ($administrator->wasRecentlyCreated) {
                $administrator->syncPermissions($permissions->except(Capability::ManageProtectedRoles->value)->values());
            }

            $readOperations = [Capability::ViewProducts->value, Capability::ViewWarehouses->value, Capability::ViewInventory->value];

            $stockOperations = [Capability::ReceiveStock->value, Capability::DispatchStock->value, Capability::ReceiveTransfers->value];

            foreach ([
                'Warehouse Manager' => [
                    ...$readOperations, ...$stockOperations, Capability::ManageWarehouses->value,
                    Capability::AdjustStock->value, Capability::TransferStock->value,
                    Capability::ReconcileStock->value, Capability::ManageStockThresholds->value,
                ],
                'Warehouse Staff' => [...$readOperations, ...$stockOperations],
                'Procurement Officer' => $readOperations,
                'Analyst' => [],
            ] as $name => $grants) {
                $role = Role::query()->firstOrCreate(['name' => $name, 'guard_name' => 'web'], ['is_system' => true]);

                if ($role->wasRecentlyCreated) {
                    $role->syncPermissions($permissions->only($grants)->values());
                }
            }
        });
    }
}
