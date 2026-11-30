<?php

namespace App\Modules\Identity\Actions;

use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use App\Modules\Identity\AccountStatus;
use App\Modules\Identity\Capability;
use App\Modules\Identity\Models\Role;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;

class ManageUsers
{
    public function __construct(private IdentityChanges $changes, private RecordAudit $audit) {}

    public function updateProfile(User $actor, User $user, string $name, string $email, ?string $username = null): void
    {
        $this->changes->run(function () use ($actor, $user, $name, $email, $username): void {
            if (! $actor->is($user)) {
                $actor = $this->changes->authorize($actor, Capability::UpdateUsers);
            }

            $user = User::query()->lockForUpdate()->findOrFail($user->id);
            $this->authorizeTarget($actor, $user);

            $nameChanged = $user->name !== $name;
            $emailChanged = $user->email !== $email;

            $usernameChanged = $username !== null && $user->username !== $username;

            if (! $nameChanged && ! $emailChanged && ! $usernameChanged) {
                return;
            }

            if ($emailChanged) {
                $demoAccounts = config('showcase.accounts');
                if (array_key_exists($user->email, $demoAccounts) || array_key_exists($email, $demoAccounts)) {
                    throw ValidationException::withMessages(['email' => 'Demo sign-in addresses cannot be changed or reassigned.']);
                }

                $this->changes->protectLastSuperAdmin($user);
                Password::deleteToken($user);
                $user->email_verified_at = null;
                $this->changes->revokeSessions($user, $actor->is($user) ? request()->session()->getId() : null);
            }

            if ($usernameChanged) {
                $user->username = $username;
            }

            $user->update(['name' => $name, 'email' => $email]);
            $this->audit->handle(AuditEvent::UserUpdated, $user->id, $actor->id, [
                'name_changed' => $nameChanged,
                'email_changed' => $emailChanged,
                'username_changed' => $usernameChanged,
            ]);

        });
    }

    /** @param list<int> $roleIds */
    public function assignRoles(User $actor, User $user, array $roleIds): void
    {
        $this->changes->run(function () use ($actor, $user, $roleIds): void {
            $actor = $this->changes->authorize($actor, Capability::AssignRoles);

            abort_if($actor->is($user), 403);
            $user = User::query()->lockForUpdate()->findOrFail($user->id);
            $this->authorizeTarget($actor, $user);
            $roles = Role::query()->with('permissions')->where('guard_name', 'web')->whereKey($roleIds)->get();

            if ($roles->count() !== count($roleIds)) {
                throw ValidationException::withMessages(['role_ids' => 'Select existing roles.']);
            }

            foreach ($roles as $role) {
                $this->changes->authorizeGrants($actor, $role->permissions->pluck('name'));
                if ($role->name === Role::SUPER_ADMIN) {
                    abort_unless($actor->hasRole(Role::SUPER_ADMIN, 'web'), 403);
                }
            }

            if ($user->hasRole(Role::SUPER_ADMIN, 'web') && ! $roles->contains('name', Role::SUPER_ADMIN)) {
                $this->changes->protectLastSuperAdmin($user);
            }

            $previousRoleIds = array_values($user->roles->map(fn ($role): int => (int) $role->getKey())->all());
            $user->syncRoles($roles);

            $this->audit->handle(AuditEvent::UserRolesChanged, $user->id, $actor->id, [
                'previous_role_ids' => $previousRoleIds,
                'role_ids' => $roleIds,
            ]);
        });
    }

    public function changeStatus(User $actor, User $user, AccountStatus $status): void
    {
        $this->changes->run(function () use ($actor, $user, $status): void {
            $closingOwnAccount = $actor->is($user) && $status === AccountStatus::Inactive;
            $actor = $closingOwnAccount
                ? User::query()->findOrFail($actor->id)
                : $this->changes->authorize($actor, Capability::DeactivateUsers);

            $user = User::query()->lockForUpdate()->findOrFail($user->id);
            $this->authorizeTarget($actor, $user);

            if ($status === AccountStatus::Inactive && $user->status !== AccountStatus::Inactive) {
                $this->changes->protectLastSuperAdmin($user);
                $user->status = AccountStatus::Inactive;
                $this->changes->revokeSessions($user);
                Password::deleteToken($user);
                $this->audit->handle(AuditEvent::UserDeactivated, $user->id, $actor->id);

                return;
            }

            if ($status !== AccountStatus::Active || $user->status !== AccountStatus::Inactive || $user->roles->isEmpty()) {
                throw ValidationException::withMessages(['account' => 'Only an inactive account with a role can be reactivated.']);
            }

            $user->forceFill(['status' => AccountStatus::Active])->save();
            $this->audit->handle(AuditEvent::UserReactivated, $user->id, $actor->id);
        });
    }

    public function delete(User $actor, User $user): void
    {
        $this->changes->run(function () use ($actor, $user): void {
            $actor = $this->changes->authorize($actor, Capability::DeactivateUsers);

            abort_if($actor->is($user), 403);
            $user = User::query()->lockForUpdate()->findOrFail($user->id);
            $this->authorizeTarget($actor, $user);
            $this->changes->protectLastSuperAdmin($user);

            $user->status = AccountStatus::Inactive;
            $this->changes->revokeSessions($user);
            Password::deleteToken($user);
            $user->delete();
            $this->audit->handle(AuditEvent::UserDeleted, $user->id, $actor->id);
        });
    }

    public function requestPasswordReset(User $actor, User $user): void
    {
        $this->changes->run(function () use ($actor, $user): void {
            $actor = $this->changes->authorize($actor, Capability::ResetUserPasswords);
            $user = User::query()->lockForUpdate()->findOrFail($user->id);
            $this->authorizeTarget($actor, $user);

            if ($user->status === AccountStatus::Inactive) {
                throw ValidationException::withMessages(['account' => 'Reactivate this account before sending a reset link.']);
            }

            $this->audit->handle(AuditEvent::UserResetRequested, $user->id, $actor->id);
            DB::afterCommit(fn () => Password::sendResetLink(['email' => $user->email]));
        });
    }

    private function authorizeTarget(User $actor, User $target): void
    {
        abort_unless($this->changes->canManageAccount($actor, $target), 403);
    }
}
