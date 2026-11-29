<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use App\Modules\Identity\AccountStatus;
use App\Modules\Identity\Actions\IdentityChanges;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use Laravel\Fortify\Contracts\ResetsUserPasswords;

class ResetUserPassword implements ResetsUserPasswords
{
    use PasswordValidationRules;

    public function __construct(private IdentityChanges $changes, private RecordAudit $audit) {}

    /**
     * Validate and reset the user's forgotten password.
     *
     * @param  array<string, string>  $input
     */
    public function reset(User $user, array $input): void
    {
        Validator::make($input, [
            'password' => $this->passwordRules(),
        ])->validate();

        $this->changes->run(function () use ($user, $input): void {
            $account = User::query()->lockForUpdate()->findOrFail($user->id);
            if ($account->status === AccountStatus::Inactive || $account->email !== $user->email) {
                throw ValidationException::withMessages(['email' => __('passwords.token')]);
            }

            $account->password = $input['password'];
            $this->changes->revokeSessions($account);
            $this->audit->handle(AuditEvent::UserPasswordChanged, $account->id, $account->id);
            $user->setRawAttributes($account->getAttributes(), true);
        });
    }
}
