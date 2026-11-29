<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use App\Modules\Identity\AccountStatus;
use App\Modules\Identity\Actions\IdentityChanges;
use App\Modules\Identity\Models\Role;
use Illuminate\Console\Command;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class BootstrapSuperAdmin extends Command
{
    protected $signature = 'stockwise:bootstrap-super-admin {email : Email of an existing demo account}';

    protected $description = 'Activate the first StockWise Super Admin account';

    public function handle(IdentityChanges $changes, RecordAudit $audit): int
    {
        $email = Str::lower(trim((string) $this->argument('email')));

        try {
            $changes->run(function () use ($email, $audit): void {
                $role = Role::query()->where('name', Role::SUPER_ADMIN)->where('guard_name', 'web')->where('is_system', true)->first();

                if (! $role || $role->users()->exists()) {
                    throw ValidationException::withMessages(['account' => 'Seed the identity roles first. Bootstrap is only available before a Super Admin is assigned.']);
                }

                $user = User::query()->where('email', $email)->lockForUpdate()->first();
                if (! array_key_exists($email, config('showcase.accounts')) || ! $user || $user->status === AccountStatus::Inactive) {
                    throw ValidationException::withMessages(['account' => 'Choose an existing demo account that is not inactive.']);
                }

                $previous = array_values($user->roles->map(fn ($role): int => (int) $role->getKey())->all());
                $user->assignRole($role);
                $user->forceFill(['status' => AccountStatus::Active])->save();
                $audit->handle(AuditEvent::UserApproved, $user->id, details: [
                    'previous_role_ids' => $previous,
                    'role_ids' => array_values($user->roles->map(fn ($role): int => (int) $role->getKey())->all()),
                ]);
            });
        } catch (ValidationException $exception) {
            $this->error($exception->getMessage());

            return self::FAILURE;
        }

        $this->info('Super Admin activated. Sign in with that demo account.');

        return self::SUCCESS;
    }
}
