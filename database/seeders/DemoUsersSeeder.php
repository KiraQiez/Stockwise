<?php

namespace Database\Seeders;

use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use App\Modules\Identity\AccountStatus;
use App\Modules\Identity\Actions\IdentityChanges;
use App\Modules\Identity\Models\Role;
use Illuminate\Database\Seeder;
use RuntimeException;

class DemoUsersSeeder extends Seeder
{
    public function run(IdentityChanges $changes, RecordAudit $audit): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new RuntimeException('Demo users can only be seeded in local and testing environments.');
        }

        $this->call(IdentityPermissionsSeeder::class);

        $accounts = [
            'superadmin' => ['Super Admin', Role::SUPER_ADMIN],
            'admin' => ['Administrator', 'Administrator'],
            'warehousemanager' => ['Warehouse Manager', 'Warehouse Manager'],
            'warehousestaff1' => ['Warehouse Staff 1', 'Warehouse Staff'],
            'warehousestaff2' => ['Warehouse Staff 2', 'Warehouse Staff'],
            'procurementofficer' => ['Procurement Officer', 'Procurement Officer'],
            'analyst' => ['Analyst', 'Analyst'],
        ];

        $changes->run(function () use ($accounts, $audit): void {
            foreach ($accounts as $address => [$name, $roleName]) {
                $email = $address.'@example.com';
                $user = User::query()->firstOrCreate(['email' => $email], ['name' => $name, 'password' => 'password']);

                if (! $user->wasRecentlyCreated) {
                    $this->command?->line("Kept existing account {$email}.");

                    continue;
                }

                $role = Role::findByName($roleName, 'web');
                $user->forceFill(['status' => AccountStatus::Active, 'email_verified_at' => now()])->save();
                $user->assignRole($role);
                $audit->handle(AuditEvent::UserApproved, $user->id, details: ['role_ids' => [(int) $role->getKey()]]);
            }
        });
    }
}
