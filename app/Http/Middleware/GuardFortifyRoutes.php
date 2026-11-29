<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Modules\Identity\AccountStatus;
use App\Modules\Identity\AdminSession;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class GuardFortifyRoutes
{
    public function __construct(private ThrottleRequests $throttle) {}

    /** @param Closure(Request): Response $next */
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->routeIs('register.store', 'password.email', 'password.update', 'password.confirm.store')) {
            return $this->throttle->handle($request, $next, 'auth-entry');
        }

        if ($request->routeIs('two-factor.login.store') && is_int($id = $request->session()->get('login.id'))) {
            return DB::transaction(function () use ($id, $request, $next): Response {
                User::query()->whereKey($id)->lockForUpdate()->first();

                return $next($request);
            });
        }

        if ($request->routeIs('two-factor.*') && ! $request->routeIs('two-factor.login*') && ($user = $request->user())) {
            abort_unless($user->status === AccountStatus::Active && $user->hasVerifiedEmail(), 403);

            if ($user->hasEnabledTwoFactorAuthentication() && ! $request->routeIs('two-factor.disable')) {
                abort_unless(hash_equals(AdminSession::proof($user), (string) $request->session()->get('identity.mfa')), 403);
            }
        }

        return $next($request);
    }
}
