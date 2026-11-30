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

        $changes->run(function () use ($audit): void {
            foreach (config('showcase.accounts') as $email => $account) {
                $user = User::withTrashed()->firstOrCreate(
                    ['email' => $email],
                    ['name' => $account['name'], 'password' => config('showcase.password')],
                );

                if (! $user->wasRecentlyCreated) {
                    $this->command?->line("Kept existing account {$email}.");

                    continue;
                }

                $role = Role::findByName($account['role'], 'web');
                $user->forceFill(['status' => AccountStatus::Active])->save();
                $user->assignRole($role);
                $audit->handle(AuditEvent::UserApproved, $user->id, details: ['role_ids' => [(int) $role->getKey()]]);
            }
        });
    }
}
