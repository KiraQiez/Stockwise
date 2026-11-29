<?php

use App\Modules\Identity\Http\Controllers\AccountStatusController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::inertia('register', 'auth/register')->name('register');
Route::post('register', fn () => abort(403, 'Registration is disabled.'))->name('register.store');

Route::get('account-status', AccountStatusController::class)
    ->middleware('auth')
    ->name('account.status');

Route::middleware(['auth', 'account.active'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');
});

require __DIR__.'/settings.php';
require __DIR__.'/administration.php';
