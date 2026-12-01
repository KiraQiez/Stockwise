<?php

use App\Modules\Inventory\Http\Controllers\InventoryController;
use App\Modules\Inventory\Http\Controllers\TransfersController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'account.active'])->prefix('inventory')->name('inventory.')->group(function (): void {
    Route::get('/', [InventoryController::class, 'index'])->name('index');
    Route::get('balances/{warehouse}/edit', [InventoryController::class, 'editCapacities'])->whereNumber('warehouse')->name('balances.edit');
    Route::patch('balances/{warehouse}', [InventoryController::class, 'updateCapacities'])->whereNumber('warehouse')->name('balances.update');
    Route::get('post', [InventoryController::class, 'posting'])->name('posting');
    Route::post('post', [InventoryController::class, 'store'])->name('store');
    Route::get('history', [InventoryController::class, 'history'])->name('history');
    Route::post('history/{movement}/correct', [InventoryController::class, 'correct'])->whereNumber('movement')->name('correct');
    Route::get('reservations', [InventoryController::class, 'reservations'])->name('reservations');
    Route::post('reservations/{reservation}', [InventoryController::class, 'resolveReservation'])->whereNumber('reservation')->name('resolve-reservation');
    Route::get('reconciliation', [InventoryController::class, 'reconciliation'])->name('reconciliation');
    Route::post('thresholds', [InventoryController::class, 'threshold'])->name('threshold');
    Route::get('transfers', [TransfersController::class, 'index'])->name('transfers.index');
    Route::get('transfers/create', [TransfersController::class, 'create'])->name('transfers.create');
    Route::post('transfers', [TransfersController::class, 'store'])->name('transfers.store');
    Route::get('transfers/{transfer}', [TransfersController::class, 'show'])->whereNumber('transfer')->name('transfers.show');
    Route::post('transfers/{transfer}', [TransfersController::class, 'post'])->whereNumber('transfer')->name('transfers.post');
});
