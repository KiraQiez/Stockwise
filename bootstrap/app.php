<?php

use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\RejectInactiveAccount;
use App\Http\Middleware\RequireActiveAccount;
use App\Http\Middleware\RequireAdministrativeMfa;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->encryptCookies(except: ['appearance', 'sidebar_state']);
        $middleware->alias([
            'account.active' => RequireActiveAccount::class,
            'admin.mfa' => RequireAdministrativeMfa::class,
        ]);

        $middleware->web(append: [
            RejectInactiveAccount::class,
            HandleAppearance::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
        $exceptions->render(function (AccessDeniedHttpException $exception, Request $request): void {
            if ($request->routeIs('admin.*', 'two-factor.*', 'profile.*')) {
                Log::notice('Protected request declined.', [
                    'route' => $request->route()?->getName(),
                    'actor_id' => $request->user()?->id,
                ]);
            }
        });
    })->create();
