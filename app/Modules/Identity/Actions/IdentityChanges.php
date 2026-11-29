<?php

namespace App\Modules\Identity\Actions;

use App\Models\User;
use App\Modules\Identity\AccountStatus;
use App\Modules\Identity\AdminSession;
use App\Modules\Identity\Capability;
use App\Modules\Identity\Models\Role;
use Closure;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class IdentityChanges
{
    /**
     * @template T
     *
     * @param  Closure(): T  $change
     * @return T
     */
    public function run(Closure $change): mixed
    {
        return DB::transaction(function () use ($change): mixed {
            Role::query()->where('name', Role::SUPER_ADMIN)->where('guard_name', 'web')->lockForUpdate()->first();

            return $change();
        });
    }

    public function authorize(User $actor, Capability $capability): User
    {
        $actor = User::query()->findOrFail($actor->id);
        Gate::forUser($actor)->authorize($capability->value);
        AdminSession::authorizeSensitiveChange($actor, request());

        return $actor;
    }

    /** @param iterable<string> $permissions */
    public function authorizeGrants(User $actor, iterable $permissions): void
    {
        abort_unless($this->canManageGrants($actor, $permissions), 403);
    }

    /** @param iterable<string> $permissions */
    public function canManageGrants(User $actor, iterable $permissions): bool
    {
        $available = $actor->getPermissionsViaRoles()->pluck('name');

        foreach ($permissions as $permission) {
            if (! Capability::tryFrom($permission) || ! $available->contains($permission)
                || ($permission === Capability::ManageProtectedRoles->value && ! $actor->hasRole(Role::SUPER_ADMIN, 'web'))) {
                return false;
            }
        }

        return true;
    }

    public function canManageAccount(User $actor, User $target): bool
    {
        return $actor->is($target)
            || ((! $target->hasRole(Role::SUPER_ADMIN, 'web') || $actor->hasRole(Role::SUPER_ADMIN, 'web'))
                && $this->canManageGrants($actor, $target->getPermissionsViaRoles()->pluck('name')));
    }

    public function protectLastSuperAdmin(User $user): void
    {
        if ($user->status !== AccountStatus::Active || ! $user->hasVerifiedEmail()
            || ! $user->hasEnabledTwoFactorAuthentication() || ! $user->hasRole(Role::SUPER_ADMIN, 'web')
        ) {
            return;
        }

        if (! User::role(Role::SUPER_ADMIN, 'web')
            ->whereKeyNot($user->id)
            ->where('status', AccountStatus::Active)
            ->whereNotNull('email_verified_at')
            ->whereNotNull('two_factor_confirmed_at')
            ->whereNotNull('two_factor_secret')
            ->exists()) {
            throw ValidationException::withMessages(['account' => 'Keep at least one active, verified Super Admin with confirmed two-factor authentication.']);
        }
    }

    public function revokeSessions(User $user, ?string $exceptSession = null): void
    {
        $user->setRememberToken(Str::random(60));
        $user->save();

        if (config('session.driver') === 'database') {
            DB::connection(config('session.connection'))
                ->table(config('session.table'))
                ->where('user_id', $user->id)
                ->when($exceptSession, fn ($query) => $query->where('id', '<>', $exceptSession))
                ->delete();
        }
    }
}
