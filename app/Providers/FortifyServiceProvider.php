<?php

namespace App\Providers;

use App\Actions\Fortify\ConfirmAccountMfa;
use App\Actions\Fortify\CreateNewUser;
use App\Actions\Fortify\DisableAccountMfa;
use App\Actions\Fortify\EnableAccountMfa;
use App\Actions\Fortify\ResetUserPassword;
use App\Models\User;
use App\Modules\Identity\AccountStatus;
use App\Modules\Identity\AdminSession;
use Illuminate\Auth\Events\Failed;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Laravel\Fortify\Actions\ConfirmTwoFactorAuthentication;
use Laravel\Fortify\Actions\DisableTwoFactorAuthentication;
use Laravel\Fortify\Actions\EnableTwoFactorAuthentication;
use Laravel\Fortify\Events\ValidTwoFactorAuthenticationCodeProvided;
use Laravel\Fortify\Features;
use Laravel\Fortify\Fortify;

class FortifyServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(EnableTwoFactorAuthentication::class, EnableAccountMfa::class);
        $this->app->bind(ConfirmTwoFactorAuthentication::class, ConfirmAccountMfa::class);
        $this->app->bind(DisableTwoFactorAuthentication::class, DisableAccountMfa::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureActions();
        $this->configureViews();
        $this->configureRateLimiting();

        Event::listen(ValidTwoFactorAuthenticationCodeProvided::class, function (ValidTwoFactorAuthenticationCodeProvided $event): void {
            $account = $event->user->fresh();
            abort_if(! $account || $account->status === AccountStatus::Inactive, 403);
            abort_unless(hash_equals(AdminSession::proof($account), AdminSession::proof($event->user)), 403);
            abort_unless(hash_equals(hash('sha256', $account->password), (string) request()->session()->pull('identity.challenge_password')), 403);
            request()->session()->put('identity.mfa', AdminSession::proof($account));
        });

        Event::listen(Failed::class, function (Failed $event): void {
            Log::notice('Authentication declined.', ['guard' => $event->guard]);
        });
    }

    /**
     * Configure Fortify actions.
     */
    private function configureActions(): void
    {
        Fortify::resetUserPasswordsUsing(ResetUserPassword::class);
        Fortify::createUsersUsing(CreateNewUser::class);
        Fortify::authenticateUsing(function (Request $request): ?User {
            $user = User::query()->where('email', Str::lower($request->string('email')->toString()))->first();

            if ($user && Hash::check($request->string('password')->toString(), $user->password) && $user->status !== AccountStatus::Inactive) {
                if ($user->hasEnabledTwoFactorAuthentication()) {
                    $request->session()->put('identity.challenge_password', hash('sha256', $user->password));
                }

                return $user;
            }

            return null;
        });
    }

    /**
     * Configure Fortify views.
     */
    private function configureViews(): void
    {
        Fortify::loginView(fn (Request $request) => Inertia::render('auth/login', [
            'canResetPassword' => Features::enabled(Features::resetPasswords()),
            'status' => $request->session()->get('status'),
        ]));

        Fortify::resetPasswordView(fn (Request $request) => Inertia::render('auth/reset-password', [
            'email' => $request->email,
            'token' => $request->route('token'),
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
        ]));

        Fortify::requestPasswordResetLinkView(fn (Request $request) => Inertia::render('auth/forgot-password', [
            'status' => $request->session()->get('status'),
        ]));

        Fortify::registerView(fn () => Inertia::render('auth/register', [
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
        ]));

        Fortify::verifyEmailView(fn (Request $request) => Inertia::render('auth/verify-email', [
            'status' => $request->session()->get('status'),
        ]));

        Fortify::confirmPasswordView(fn () => Inertia::render('auth/confirm-password'));
        Fortify::twoFactorChallengeView(fn () => Inertia::render('auth/two-factor-challenge'));

    }

    /**
     * Configure rate limiting.
     */
    private function configureRateLimiting(): void
    {

        RateLimiter::for('login', function (Request $request) {
            $throttleKey = Str::transliterate(Str::lower($request->input(Fortify::username())).'|'.$request->ip());

            return Limit::perMinute(5)->by($throttleKey);
        });

        RateLimiter::for('two-factor', fn (Request $request) => Limit::perMinute(5)
            ->by($request->session()->get('login.id').'|'.$request->ip()));

        RateLimiter::for('auth-entry', fn (Request $request) => Limit::perMinute(10)
            ->by($request->route()?->getName().'|'.$request->ip()));

    }
}
