<?php

namespace App\Modules\Identity\Http\Controllers;

use App\Modules\Identity\AccountStatus;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AccountStatusController
{
    public function __invoke(Request $request): RedirectResponse|Response
    {
        if ($request->user()->status === AccountStatus::Active) {
            return to_route('dashboard');
        }

        return Inertia::render('auth/account-status');
    }
}
