<?php

namespace App\Actions\Fortify;

use App\Models\User;
use App\Modules\Identity\Actions\IdentityChanges;
use Laravel\Fortify\Actions\EnableTwoFactorAuthentication;
use Laravel\Fortify\Contracts\TwoFactorAuthenticationProvider;

class EnableAccountMfa extends EnableTwoFactorAuthentication
{
    public function __construct(TwoFactorAuthenticationProvider $provider, private IdentityChanges $changes)
    {
        parent::__construct($provider);
    }

    public function __invoke($user, $force = false): void
    {
        abort_unless($user instanceof User, 403);

        $this->changes->run(function () use ($user): void {
            $account = User::query()->lockForUpdate()->findOrFail($user->id);
            abort_if($account->hasEnabledTwoFactorAuthentication(), 403);

            parent::__invoke($account);
            $user->setRawAttributes($account->getAttributes(), true);
        });
    }
}
