<?php

use App\Modules\Audit\Http\Controllers\AuditController;
use App\Modules\Identity\Http\Controllers\RolesController;
use App\Modules\Identity\Http\Controllers\UsersController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'account.active'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('users', [UsersController::class, 'index'])->name('users.index');
    Route::get('users/create', [UsersController::class, 'create'])->name('users.create');
    Route::post('users', [UsersController::class, 'store'])->name('users.store');
    Route::get('users/{user}', [UsersController::class, 'show'])->name('users.show');
    Route::get('roles', [RolesController::class, 'index'])->name('roles.index');
    Route::get('roles/create', [RolesController::class, 'create'])->name('roles.create');
    Route::get('roles/{role}', [RolesController::class, 'show'])->name('roles.show');
    Route::get('audit', AuditController::class)->name('audit.index');

    Route::middleware('password.confirm:password.confirm,900')->group(function () {
        Route::delete('users/{user}', [UsersController::class, 'destroy'])->name('users.destroy');
        Route::patch('users/{user}', [UsersController::class, 'update'])->name('users.update');
        Route::put('users/{user}/roles', [UsersController::class, 'rolesUpdate'])->name('users.roles.update');
        Route::patch('users/{user}/status', [UsersController::class, 'status'])->name('users.status');
        Route::post('users/{user}/password-reset', [UsersController::class, 'resetPassword'])->name('users.reset-password');
        Route::post('roles', [RolesController::class, 'store'])->name('roles.store');
        Route::patch('roles/{role}', [RolesController::class, 'update'])->name('roles.update');
        Route::delete('roles/{role}', [RolesController::class, 'destroy'])->name('roles.destroy');
    });
});
