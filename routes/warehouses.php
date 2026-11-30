<?php

use App\Modules\Warehouse\Http\Controllers\LocationsController;
use App\Modules\Warehouse\Http\Controllers\WarehousesController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'account.active'])->prefix('warehouses')->name('warehouses.')->scopeBindings()->group(function (): void {
    Route::get('/', [WarehousesController::class, 'index'])->name('index');
    Route::get('create', [WarehousesController::class, 'create'])->name('create');
    Route::post('/', [WarehousesController::class, 'store'])->name('store');
    Route::get('{warehouse}', [WarehousesController::class, 'show'])->name('show');
    Route::patch('{warehouse}', [WarehousesController::class, 'update'])->name('update');
    Route::patch('{warehouse}/archive', [WarehousesController::class, 'archive'])->name('archive');
    Route::post('{warehouse}/locations', [LocationsController::class, 'store'])->name('locations.store');
    Route::patch('{warehouse}/locations/{location}', [LocationsController::class, 'update'])->name('locations.update');
    Route::patch('{warehouse}/locations/{location}/archive', [LocationsController::class, 'archive'])->name('locations.archive');
});
