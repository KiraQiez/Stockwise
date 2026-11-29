<?php

use App\Modules\Identity\Http\Controllers\AccountStatusController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::get('account-status', AccountStatusController::class)
    ->middleware(['auth', 'verified'])
    ->name('account.status');

Route::middleware(['auth', 'account.active', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');
});

require __DIR__.'/settings.php';
require __DIR__.'/administration.php';
