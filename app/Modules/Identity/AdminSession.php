<?php

namespace App\Modules\Identity;

use App\Models\User;
use Illuminate\Http\Request;

class AdminSession
{
    public static function proof(User $user): string
    {
        return hash('sha256', $user->id.'|'.$user->two_factor_secret);
    }

    public static function authorizeSensitiveChange(User $user, Request $request): void
    {
        if ($user->hasAdministrativeCapability()) {
            abort_unless(
                $user->hasEnabledTwoFactorAuthentication()
                && hash_equals(self::proof($user), (string) $request->session()->get('identity.mfa')),
                403,
            );
        }
    }
}
