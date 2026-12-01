<?php

use App\Modules\Catalog\Http\Controllers\CatalogReferencesController;
use App\Modules\Catalog\Http\Controllers\ProductsController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'account.active'])->prefix('catalog')->name('catalog.')->group(function (): void {
    Route::get('products', [ProductsController::class, 'index'])->name('products.index');
    Route::get('products/create', [ProductsController::class, 'create'])->name('products.create');
    Route::post('products', [ProductsController::class, 'store'])->name('products.store');
    Route::get('products/{product}', [ProductsController::class, 'show'])->name('products.show');
    Route::get('products/{product}/image', [ProductsController::class, 'image'])->name('products.image');
    Route::patch('products/{product}', [ProductsController::class, 'update'])->name('products.update');
    Route::patch('products/{product}/archive', [ProductsController::class, 'archive'])->name('products.archive');
    Route::get('references', [CatalogReferencesController::class, 'index'])->name('references.index');
    Route::post('categories', [CatalogReferencesController::class, 'storeCategory'])->name('categories.store');
    Route::patch('categories/{category}', [CatalogReferencesController::class, 'updateCategory'])->name('categories.update');
    Route::patch('categories/{category}/unarchive', [CatalogReferencesController::class, 'unarchiveCategory'])->name('categories.unarchive');
    Route::patch('categories/{category}/archive', [CatalogReferencesController::class, 'archiveCategory'])->name('categories.archive');
    Route::post('units', [CatalogReferencesController::class, 'storeUnit'])->name('units.store');
    Route::patch('units/{unit}', [CatalogReferencesController::class, 'updateUnit'])->name('units.update');
    Route::patch('units/{unit}/unarchive', [CatalogReferencesController::class, 'unarchiveUnit'])->name('units.unarchive');
    Route::patch('units/{unit}/archive', [CatalogReferencesController::class, 'archiveUnit'])->name('units.archive');
});
