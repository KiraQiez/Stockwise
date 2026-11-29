<?php

namespace App\Actions\Fortify;

use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use App\Modules\Identity\Actions\IdentityChanges;
use App\Modules\Identity\AdminSession;
use Laravel\Fortify\Actions\DisableTwoFactorAuthentication;

class DisableAccountMfa extends DisableTwoFactorAuthentication
{
    public function __construct(private IdentityChanges $changes, private RecordAudit $audit) {}

    public function __invoke($user): void
    {
        abort_unless($user instanceof User, 403);

        $this->changes->run(function () use ($user): void {
            $account = User::query()->lockForUpdate()->findOrFail($user->id);
            $this->changes->protectLastSuperAdmin($account);

            if ($account->hasEnabledTwoFactorAuthentication()) {
                abort_unless(hash_equals(AdminSession::proof($account), (string) request()->session()->get('identity.mfa')), 403);
            }

            if ($account->two_factor_secret !== null) {
                parent::__invoke($account);
                $this->audit->handle(AuditEvent::UserMfaDisabled, $account->id, $account->id);
                $user->setRawAttributes($account->getAttributes(), true);
            }
        });

        request()->session()->forget('identity.mfa');
    }
}
