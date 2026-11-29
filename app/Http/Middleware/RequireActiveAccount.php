<?php

namespace App\Http\Middleware;

use App\Modules\Identity\AccountStatus;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RequireActiveAccount
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user()?->status !== AccountStatus::Active) {
            abort_if($request->expectsJson(), 403);

            return to_route('account.status');
        }

        return $next($request);
    }
}
