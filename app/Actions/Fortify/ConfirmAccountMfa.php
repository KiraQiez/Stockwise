<?php

namespace App\Actions\Fortify;

use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use App\Modules\Identity\Actions\IdentityChanges;
use App\Modules\Identity\AdminSession;
use Laravel\Fortify\Actions\ConfirmTwoFactorAuthentication;
use Laravel\Fortify\Contracts\TwoFactorAuthenticationProvider;

class ConfirmAccountMfa extends ConfirmTwoFactorAuthentication
{
    public function __construct(TwoFactorAuthenticationProvider $provider, private IdentityChanges $changes, private RecordAudit $audit)
    {
        parent::__construct($provider);
    }

    public function __invoke($user, $code): void
    {
        abort_unless($user instanceof User, 403);

        $account = $this->changes->run(function () use ($user, $code): User {
            $account = User::query()->lockForUpdate()->findOrFail($user->id);
            abort_if($account->hasEnabledTwoFactorAuthentication(), 403);

            parent::__invoke($account, $code);
            $this->audit->handle(AuditEvent::UserMfaEnabled, $account->id, $account->id);

            return $account;
        });

        $user->setRawAttributes($account->getAttributes(), true);
        request()->session()->put('identity.mfa', AdminSession::proof($account));
    }
}
