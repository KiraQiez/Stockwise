<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Symfony\Component\HttpFoundation\Response;

class GuardFortifyRoutes
{
    public function __construct(private ThrottleRequests $throttle) {}

    /** @param Closure(Request): Response $next */
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->routeIs('password.email', 'password.update', 'password.confirm.store')) {
            return $this->throttle->handle($request, $next, 'auth-entry');
        }

        return $next($request);
    }
}
