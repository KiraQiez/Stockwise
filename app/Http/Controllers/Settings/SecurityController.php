<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\PasswordUpdateRequest;
use App\Http\Requests\Settings\TwoFactorAuthenticationRequest;
use App\Models\User;
use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use App\Modules\Identity\Actions\IdentityChanges;
use App\Modules\Identity\AdminSession;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Fortify\Features;

class SecurityController extends Controller
{
    /**
     * Show the user's security settings page.
     */
    public function edit(TwoFactorAuthenticationRequest $request): Response
    {
        $canManageTwoFactor = Features::enabled(Features::twoFactorAuthentication());
        $twoFactorEnabled = $request->user()->hasEnabledTwoFactorAuthentication();
        $props = [
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
            'canManageTwoFactor' => $canManageTwoFactor,
        ];

        if ($canManageTwoFactor) {
            $props['twoFactorEnabled'] = $twoFactorEnabled;
            $props['mfa'] = [
                'enabled' => $twoFactorEnabled,
                'pending' => $request->user()->two_factor_secret !== null && ! $twoFactorEnabled,
                'passwordConfirmed' => now()->getTimestamp() - (int) $request->session()->get('auth.password_confirmed_at') < config('auth.password_timeout'),
            ];
        }

        return Inertia::render('settings/security', $props);
    }

    /**
     * Update the user's password.
     */
    public function update(PasswordUpdateRequest $request, IdentityChanges $changes, RecordAudit $audit): RedirectResponse
    {
        $changes->run(function () use ($request, $changes, $audit): void {
            $user = User::query()->lockForUpdate()->findOrFail($request->user()->id);
            AdminSession::authorizeSensitiveChange($user, $request);
            if (! Hash::check($request->validated('current_password'), $user->password)) {
                throw ValidationException::withMessages(['current_password' => 'The password is incorrect.']);
            }

            $user->password = $request->validated('password');
            $changes->revokeSessions($user, $request->session()->getId());
            $audit->handle(AuditEvent::UserPasswordChanged, $user->id, $user->id);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Password updated.')]);

        return back();
    }
}
