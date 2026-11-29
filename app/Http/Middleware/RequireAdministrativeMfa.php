<?php

namespace App\Http\Middleware;

use App\Modules\Identity\AdminSession;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class RequireAdministrativeMfa
{
    /** @param Closure(Request): Response $next */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        abort_unless($user->hasAdministrativeCapability(), 403);

        if (! $user->hasEnabledTwoFactorAuthentication()) {
            abort_if($request->expectsJson(), 403);
            Inertia::flash('toast', ['type' => 'error', 'message' => 'Set up two-factor authentication to access administration.']);

            return to_route('security.edit');
        }

        if (! hash_equals(AdminSession::proof($user), (string) $request->session()->get('identity.mfa'))) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
            abort_if($request->expectsJson(), 403);

            return to_route('login');
        }

        return $next($request);
    }
}
