<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Validation\ValidationException;

Route::get('/', fn () => auth()->check() ? to_route('dashboard') : to_route('login'))->name('home');

Route::inertia('register', 'auth/register')->name('register');
Route::post('register', fn () => throw ValidationException::withMessages([
    'email' => config('showcase.disabled_message'),
]))->name('register.store');

Route::post('forgot-password', fn () => throw ValidationException::withMessages([
    'reset' => config('showcase.disabled_message'),
])->redirectTo(route('password.request')))->middleware('guest')->name('password.email');

Route::middleware(['auth', 'account.active'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');
});

require __DIR__.'/settings.php';
require __DIR__.'/administration.php';
require __DIR__.'/catalog.php';
require __DIR__.'/warehouses.php';
require __DIR__.'/inventory.php';
